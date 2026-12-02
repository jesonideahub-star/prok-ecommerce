"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_NAVIGATION_MENU_CONTENT,
  type NavigationFeaturedItem,
  type NavigationMenuImage,
  type NavigationMenuKey,
  type NavigationMenuLink,
  type NavigationPopupContent,
  normalizeNavigationPopupContent,
} from "@/lib/navigation-menu-content";
import { createClient } from "@/lib/supabase/client";

const menuTitles: Record<NavigationMenuKey, string> = {
  brands: "Brands Logo Carousel",
  "espresso-machines": "Espresso Machines Popup",
  grinders: "Grinders Popup",
  coffee: "Coffee Popup",
  flavours: "Flavours Popup",
};

function TextField({
  label,
  value,
  onChange,
  multiline = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={3}
          className="flex min-h-20 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      ) : (
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
      )}
    </div>
  );
}

function NavigationRowsEditor<
  T extends NavigationMenuLink | NavigationMenuImage | NavigationFeaturedItem,
>({
  title,
  description,
  items,
  fields,
  assignedTo,
  onChange,
  onAdd,
  onRemove,
  onBusyChange,
}: {
  title: string;
  description: string;
  items: T[];
  fields: { key: keyof T; label: string; image?: boolean }[];
  assignedTo: string;
  onChange: (index: number, key: keyof T, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-[#f0dfe2] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl text-[#35151c]">{title}</h2>
          <p className="mt-1 text-xs text-zinc-500">{description}</p>
        </div>
        <Button type="button" variant="outline" onClick={onAdd}>
          Add item
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg bg-[#fff7f8] px-3 py-4 text-sm text-zinc-500">
          No items yet. Add one to show it in this popup.
        </p>
      ) : null}

      <div className="space-y-3">
        {items.map((item, index) => (
          <div
            key={index}
            className="grid gap-4 rounded-xl border border-[#f2e8e9] bg-[#fffdfd] p-3 sm:grid-cols-2 sm:p-4"
          >
            {fields.map((field) => {
              const value = String(item[field.key] ?? "");
              return field.image ? (
                <MediaPicker
                  key={String(field.key)}
                  label={field.label}
                  value={value}
                  assignedTo={`navigation-${assignedTo}`}
                  onChange={(next) => onChange(index, field.key, next)}
                  onBusyChange={onBusyChange}
                />
              ) : (
                <TextField
                  key={String(field.key)}
                  label={field.label}
                  value={value}
                  onChange={(next) => onChange(index, field.key, next)}
                />
              );
            })}
            <div className="flex justify-end sm:col-span-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onRemove(index)}
              >
                Remove item
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function updateItem<T extends object>(
  items: T[],
  index: number,
  key: keyof T,
  value: string
): T[] {
  return items.map((item, itemIndex) =>
    itemIndex === index ? { ...item, [key]: value } : item
  );
}

export function NavigationMenuManager({ menuKey }: { menuKey: NavigationMenuKey }) {
  const isBrandPopup = menuKey === "brands";
  const [content, setContent] = useState<NavigationPopupContent>(
    DEFAULT_NAVIGATION_MENU_CONTENT[menuKey]
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const { data, error: loadError } = await createClient()
          .from("navigation_menu_content")
          .select("content")
          .eq("menu_key", menuKey)
          .maybeSingle();

        if (loadError) throw loadError;
        if (active && data) {
          setContent(normalizeNavigationPopupContent(menuKey, data.content));
        }
      } catch (loadError) {
        console.error(`Unable to load ${menuTitles[menuKey]} settings.`, loadError);
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this navigation popup."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [menuKey]);

  function updateField<K extends keyof NavigationPopupContent>(
    key: K,
    value: NavigationPopupContent[K]
  ) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  function changeCategories(
    index: number,
    key: keyof NavigationMenuLink,
    value: string
  ) {
    updateField("categories", updateItem(content.categories, index, key, value));
  }

  function changeExploreLinks(
    index: number,
    key: keyof NavigationMenuLink,
    value: string
  ) {
    updateField("exploreLinks", updateItem(content.exploreLinks, index, key, value));
  }

  function changeHeroImages(
    index: number,
    key: keyof NavigationMenuImage,
    value: string
  ) {
    updateField("heroImages", updateItem(content.heroImages, index, key, value));
  }

  function changeFeaturedItems(
    index: number,
    key: keyof NavigationFeaturedItem,
    value: string
  ) {
    updateField(
      "featuredItems",
      updateItem(content.featuredItems, index, key, value)
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loading || pendingUploads > 0) return;

    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { error: saveError } = await createClient()
        .from("navigation_menu_content")
        .upsert(
          {
            menu_key: menuKey,
            content,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "menu_key" }
        );

      if (saveError) throw saveError;
      setMessage("Navigation popup saved.");
    } catch (saveError) {
      console.error(`Unable to save ${menuTitles[menuKey]} settings.`, saveError);
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save this navigation popup."
      );
    } finally {
      setSaving(false);
    }
  }

  function resetToDefaults() {
    setContent(DEFAULT_NAVIGATION_MENU_CONTENT[menuKey]);
    setError("");
    setMessage("Defaults restored in the editor. Save to publish them.");
  }

  return (
    <form onSubmit={(event) => void save(event)} className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#d0122d] uppercase">
            Navigation popup editor
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#2b2118]">
            {menuTitles[menuKey]}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Edit the popup headings, copy, links, and images shown when customers open this navigation menu.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={loading || saving} onClick={resetToDefaults}>
            Reset to defaults
          </Button>
          <Button type="submit" disabled={loading || saving || pendingUploads > 0}>
            {saving ? "Saving…" : pendingUploads > 0 ? "Uploading…" : "Save popup"}
          </Button>
        </div>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? <p role="status" className="text-sm text-[#d0122d]">{message}</p> : null}
      {loading ? (
        <p className="rounded-xl border border-[#f0dfe2] bg-white p-5 text-sm text-zinc-500">
          Loading popup settings…
        </p>
      ) : isBrandPopup ? (
        <section className="space-y-4 rounded-2xl border border-[#f0dfe2] bg-white p-4 sm:p-5">
          <div>
            <h2 className="font-serif text-xl text-[#35151c]">Published brand logos</h2>
            <p className="mt-1 text-sm text-zinc-500">
              The popup displays every published brand with a logo and advances one
              brand at a time every 4 seconds. Manage names and logos in Brands.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <TextField
              label="Carousel heading"
              value={content.featuredHeading}
              onChange={(value) => updateField("featuredHeading", value)}
            />
            <Link
              href="/admin/brands"
              className="inline-flex h-9 items-center justify-center rounded-md border border-[#ead4d8] px-4 text-sm font-medium text-[#593b41] hover:bg-[#fff3f4]"
            >
              Manage brands and logos
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="space-y-4 rounded-2xl border border-[#f0dfe2] bg-white p-4 sm:p-5">
            <div>
              <h2 className="font-serif text-xl text-[#35151c]">Popup hero</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Main headline, supporting text, background artwork, and primary button.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Hero title"
                value={content.heroTitle}
                onChange={(value) => updateField("heroTitle", value)}
                multiline
              />
              <TextField
                label="Hero description"
                value={content.heroDescription}
                onChange={(value) => updateField("heroDescription", value)}
                multiline
              />
              <div className="sm:col-span-2">
                <MediaPicker
                  label="Hero image"
                  value={content.heroImage}
                  assignedTo={`navigation-${menuKey}`}
                  onChange={(value) => updateField("heroImage", value)}
                  onBusyChange={(busy) =>
                    setPendingUploads((current) =>
                      Math.max(0, current + (busy ? 1 : -1))
                    )
                  }
                />
              </div>
              <TextField
                label="Hero image description"
                value={content.heroImageAlt}
                onChange={(value) => updateField("heroImageAlt", value)}
              />
              <TextField
                label="Button label"
                value={content.buttonLabel}
                onChange={(value) => updateField("buttonLabel", value)}
              />
              <TextField
                label="Button link"
                value={content.buttonHref}
                onChange={(value) => updateField("buttonHref", value)}
                placeholder="/brands"
              />
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-[#f0dfe2] bg-white p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Categories heading"
                value={content.categoriesHeading}
                onChange={(value) => updateField("categoriesHeading", value)}
              />
              {menuKey === "flavours" ? null : (
                <TextField
                  label="Explore links heading"
                  value={content.exploreHeading}
                  onChange={(value) => updateField("exploreHeading", value)}
                />
              )}
              <TextField
                label="Featured items heading"
                value={content.featuredHeading}
                onChange={(value) => updateField("featuredHeading", value)}
              />
            </div>
          </section>

          <NavigationRowsEditor
            title="Categories"
            description="The first column of links and icons shown in this popup."
            items={content.categories}
            fields={[
              { key: "label", label: "Label" },
              { key: "href", label: "Link" },
              { key: "slug", label: "Category slug" },
              { key: "icon", label: "Icon name" },
            ]}
            assignedTo={menuKey}
            onChange={changeCategories}
            onAdd={() =>
              updateField("categories", [
                ...content.categories,
                { label: "", href: "", slug: "", icon: "" },
              ])
            }
            onRemove={(index) =>
              updateField(
                "categories",
                content.categories.filter((_, itemIndex) => itemIndex !== index)
              )
            }
            onBusyChange={(busy) =>
              setPendingUploads((current) =>
                Math.max(0, current + (busy ? 1 : -1))
              )
            }
          />

          {menuKey === "flavours" ? (
            <p className="rounded-xl border border-[#f0dfe2] bg-white p-4 text-sm text-zinc-600">
              The Flavours popup displays the ORSA Drinks logo in place of
              Explore links.
            </p>
          ) : (
            <NavigationRowsEditor
              title="Explore links"
              description="Additional text links shown beside the categories, when used by this popup."
              items={content.exploreLinks}
              fields={[
                { key: "label", label: "Label" },
                { key: "href", label: "Link" },
                { key: "slug", label: "Category slug" },
                { key: "icon", label: "Icon name" },
              ]}
              assignedTo={menuKey}
              onChange={changeExploreLinks}
              onAdd={() =>
                updateField("exploreLinks", [
                  ...content.exploreLinks,
                  { label: "", href: "", slug: "", icon: "" },
                ])
              }
              onRemove={(index) =>
                updateField(
                  "exploreLinks",
                  content.exploreLinks.filter((_, itemIndex) => itemIndex !== index)
                )
              }
              onBusyChange={(busy) =>
                setPendingUploads((current) =>
                  Math.max(0, current + (busy ? 1 : -1))
                )
              }
            />
          )}

          <NavigationRowsEditor
            title="Hero images"
            description="Product cutouts or artwork layered into popup designs such as Grinders and Flavours."
            items={content.heroImages}
            fields={[
              { key: "src", label: "Image", image: true },
              { key: "alt", label: "Image description" },
            ]}
            assignedTo={menuKey}
            onChange={changeHeroImages}
            onAdd={() =>
              updateField("heroImages", [...content.heroImages, { src: "", alt: "" }])
            }
            onRemove={(index) =>
              updateField(
                "heroImages",
                content.heroImages.filter((_, itemIndex) => itemIndex !== index)
              )
            }
            onBusyChange={(busy) =>
              setPendingUploads((current) =>
                Math.max(0, current + (busy ? 1 : -1))
              )
            }
          />

          <NavigationRowsEditor
            title="Featured items"
            description="Brand logos, products, or other linked cards shown at the bottom of the popup."
            items={content.featuredItems}
            fields={[
              { key: "name", label: "Name" },
              { key: "image", label: "Image", image: true },
              { key: "alt", label: "Image description" },
              { key: "href", label: "Link" },
              { key: "cta", label: "Button text" },
            ]}
            assignedTo={menuKey}
            onChange={changeFeaturedItems}
            onAdd={() =>
              updateField("featuredItems", [
                ...content.featuredItems,
                { name: "", image: "", alt: "", href: "", cta: "" },
              ])
            }
            onRemove={(index) =>
              updateField(
                "featuredItems",
                content.featuredItems.filter((_, itemIndex) => itemIndex !== index)
              )
            }
            onBusyChange={(busy) =>
              setPendingUploads((current) =>
                Math.max(0, current + (busy ? 1 : -1))
              )
            }
          />
        </>
      )}
    </form>
  );
}
