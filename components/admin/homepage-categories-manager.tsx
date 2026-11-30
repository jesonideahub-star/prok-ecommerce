"use client";

import { useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type HomepageCategory = {
  slug: string;
  title: string;
  description: string;
  button_label: string;
  button_href: string;
  image_src: string | null;
  enabled: boolean;
  sort_order: number;
};

const defaultCategories: HomepageCategory[] = [
  {
    slug: "audience-hotel",
    title: "Hotel",
    description: "Coffee solutions for every guest.",
    button_label: "Explore",
    button_href: "/espresso-machines?use=hotel",
    image_src: null,
    enabled: true,
    sort_order: 11,
  },
  {
    slug: "audience-restaurant",
    title: "Restaurant",
    description: "Complete dining solutions.",
    button_label: "Explore",
    button_href: "/espresso-machines?use=restaurant",
    image_src: null,
    enabled: true,
    sort_order: 12,
  },
  {
    slug: "audience-home",
    title: "Home",
    description: "Bring café-quality coffee home.",
    button_label: "Explore",
    button_href: "/espresso-machines?use=home",
    image_src: null,
    enabled: true,
    sort_order: 13,
  },
  {
    slug: "audience-office",
    title: "Office",
    description: "Coffee for your team's workday.",
    button_label: "Explore",
    button_href: "/espresso-machines?use=office",
    image_src: null,
    enabled: true,
    sort_order: 14,
  },
  {
    slug: "audience-cafe",
    title: "Café",
    description: "Premium coffee blends.",
    button_label: "Explore",
    button_href: "/coffee",
    image_src: null,
    enabled: true,
    sort_order: 15,
  },
];

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

export function HomepageCategoriesManager() {
  const [categories, setCategories] = useState(defaultCategories);
  const [editingCategory, setEditingCategory] = useState<HomepageCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const { data, error: loadError } = await createClient()
          .from("homepage_sections")
          .select("slug, title, description, button_label, button_href, image_src, enabled, sort_order")
          .in("slug", defaultCategories.map((category) => category.slug));

        if (loadError) throw loadError;
        if (!active) return;

        const rows = new Map((data ?? []).map((category) => [category.slug, category]));
        setCategories(
          defaultCategories.map((fallback) => {
            const category = rows.get(fallback.slug);
            return category
              ? {
                  ...fallback,
                  title: category.title ?? fallback.title,
                  description: category.description ?? fallback.description,
                  button_label: category.button_label ?? fallback.button_label,
                  button_href: category.button_href ?? fallback.button_href,
                  image_src: category.image_src,
                  enabled: category.enabled,
                  sort_order: category.sort_order,
                }
              : { ...fallback }
          })
        );
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, "Unable to load homepage categories."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingCategory || saving || pendingUploads > 0) return;
    if (!editingCategory.title.trim()) {
      setError("Enter a category name before saving.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("homepage_sections")
        .upsert(
          {
            slug: editingCategory.slug,
            title: editingCategory.title.trim(),
            description: editingCategory.description.trim() || null,
            button_label: editingCategory.button_label.trim() || "Explore",
            button_href: editingCategory.button_href.trim() || null,
            image_src: editingCategory.image_src?.trim() || null,
            enabled: editingCategory.enabled,
            sort_order: editingCategory.sort_order,
          },
          { onConflict: "slug" }
        )
        .select("slug, title, description, button_label, button_href, image_src, enabled, sort_order")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("Supabase did not return the saved homepage category.");

      const saved: HomepageCategory = {
        ...editingCategory,
        title: data.title ?? editingCategory.title,
        description: data.description ?? "",
        button_label: data.button_label ?? "Explore",
        button_href: data.button_href ?? "",
        image_src: data.image_src,
        enabled: data.enabled,
        sort_order: data.sort_order,
      };
      setCategories((current) =>
        current.map((category) => (category.slug === saved.slug ? saved : category))
      );
      setEditingCategory(null);
      setNotice(`${saved.title} homepage category saved.`);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save this homepage category."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">Homepage Categories</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Update the Hotel, Restaurant, Home, Office, and Café cards shown on the homepage.
        </p>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          Loading homepage categories…
        </p>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => {
            const isEditing = editingCategory?.slug === category.slug;
            return (
              <section
                key={category.slug}
                className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-4">
                  <AdminThumb src={category.image_src} alt={category.title} />
                  <div className="min-w-[180px] flex-1">
                    <h2 className="font-semibold text-[#2b2118]">{category.title}</h2>
                    <p className="mt-1 text-sm text-zinc-500">{category.description}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={
                      saving ||
                      pendingUploads > 0 ||
                      Boolean(editingCategory && !isEditing)
                    }
                    onClick={() =>
                      setEditingCategory(isEditing ? null : { ...category })
                    }
                  >
                    {isEditing ? "Close editor" : "Edit category"}
                  </Button>
                </div>

                {isEditing && editingCategory ? (
                  <form
                    className="grid gap-4 rounded-lg bg-[#faf6ef] p-4 md:grid-cols-2"
                    onSubmit={(event) => void saveCategory(event)}
                  >
                    <div className="space-y-2">
                      <Label htmlFor={`category-title-${category.slug}`}>Name</Label>
                      <Input
                        id={`category-title-${category.slug}`}
                        required
                        value={editingCategory.title}
                        onChange={(event) =>
                          setEditingCategory({
                            ...editingCategory,
                            title: event.target.value,
                          })
                        }
                      />
                      <Label htmlFor={`category-description-${category.slug}`}>
                        Description
                      </Label>
                      <textarea
                        id={`category-description-${category.slug}`}
                        className="min-h-24 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d0122d]"
                        value={editingCategory.description}
                        onChange={(event) =>
                          setEditingCategory({
                            ...editingCategory,
                            description: event.target.value,
                          })
                        }
                      />
                      <Label htmlFor={`category-link-${category.slug}`}>
                        Destination link
                      </Label>
                      <Input
                        id={`category-link-${category.slug}`}
                        value={editingCategory.button_href}
                        onChange={(event) =>
                          setEditingCategory({
                            ...editingCategory,
                            button_href: event.target.value,
                          })
                        }
                      />
                      <label className="flex items-center gap-2 text-sm text-[#2b2118]">
                        <input
                          type="checkbox"
                          checked={editingCategory.enabled}
                          onChange={(event) =>
                            setEditingCategory({
                              ...editingCategory,
                              enabled: event.target.checked,
                            })
                          }
                        />
                        Show on homepage
                      </label>
                    </div>
                    <div className="space-y-3">
                      <MediaPicker
                        label="Category image"
                        value={editingCategory.image_src}
                        assignedTo={`homepage-category:${category.slug}`}
                        bucketName="homepage-media"
                        onBusyChange={(busy) =>
                          setPendingUploads((current) =>
                            Math.max(0, current + (busy ? 1 : -1))
                          )
                        }
                        onChange={(image_src) =>
                          setEditingCategory({ ...editingCategory, image_src })
                        }
                      />
                      <div className="flex gap-2">
                        <Button type="submit" disabled={saving || pendingUploads > 0}>
                          {saving ? "Saving…" : "Save category"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={saving || pendingUploads > 0}
                          onClick={() => setEditingCategory(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </form>
                ) : null}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
