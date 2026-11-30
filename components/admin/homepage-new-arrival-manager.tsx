"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type HomepageSection = {
  slug: string;
  title: string;
  description: string;
  enabled: boolean;
  sort_order: number;
};

type Product = {
  id: string;
  name: string;
  category: string;
  image_src: string | null;
  price: number | string | null;
  is_new: boolean;
  status: string;
};

const defaultSection: HomepageSection = {
  slug: "new-arrival",
  title: "New Arrival Products",
  description: "Explore our latest coffee products and equipment.",
  enabled: true,
  sort_order: 3,
};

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

function formatCategory(category: string) {
  return category
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatPrice(price: number | string | null) {
  if (price === null || price === "") return "Price on request";
  const value = Number(price);
  return Number.isFinite(value)
    ? `₱${value.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`
    : "Price on request";
}

export function HomepageNewArrivalManager() {
  const [draft, setDraft] = useState(defaultSection);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingSection, setSavingSection] = useState(false);
  const [savingProductId, setSavingProductId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const supabase = createClient();
        const [sectionResult, productResult] = await Promise.all([
          supabase
            .from("homepage_sections")
            .select("slug, title, description, enabled, sort_order")
            .eq("slug", defaultSection.slug)
            .maybeSingle(),
          supabase
            .from("products")
            .select("id, name, category, image_src, price, is_new, status")
            .eq("status", "published")
            .order("name"),
        ]);

        if (sectionResult.error) throw sectionResult.error;
        if (productResult.error) throw productResult.error;
        if (!active) return;

        const savedSection = sectionResult.data
          ? {
              ...defaultSection,
              title: sectionResult.data.title ?? defaultSection.title,
              description: sectionResult.data.description ?? "",
              enabled: sectionResult.data.enabled,
              sort_order: sectionResult.data.sort_order,
            }
          : defaultSection;
        setDraft(savedSection);
        setProducts((productResult.data ?? []) as Product[]);
      } catch (loadError) {
        if (active) {
          setLoadError(
            getErrorMessage(loadError, "Unable to load homepage new arrivals.")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, []);

  async function saveSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingSection || savingProductId) return;
    if (!draft.title.trim()) {
      setError("Enter a section title before saving.");
      return;
    }

    setSavingSection(true);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("homepage_sections")
        .upsert(
          {
            slug: draft.slug,
            title: draft.title.trim(),
            description: draft.description.trim() || null,
            enabled: draft.enabled,
            sort_order: draft.sort_order,
          },
          { onConflict: "slug" }
        )
        .select("slug, title, description, enabled, sort_order")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("Supabase did not return the saved homepage section.");

      const saved: HomepageSection = {
        slug: data.slug,
        title: data.title ?? draft.title.trim(),
        description: data.description ?? "",
        enabled: data.enabled,
        sort_order: data.sort_order,
      };
      setDraft(saved);
      setNotice("New Arrival section settings saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save the New Arrival section."));
    } finally {
      setSavingSection(false);
    }
  }

  async function setNewArrival(product: Product, selected: boolean) {
    if (!product.image_src?.trim() || savingProductId || savingSection) return;

    setSavingProductId(product.id);
    setError("");
    setNotice("");

    try {
      const { data, error: updateError } = await createClient()
        .from("products")
        .update({ is_new: selected })
        .eq("id", product.id)
        .select("id, is_new")
        .maybeSingle();

      if (updateError) throw updateError;
      if (!data) throw new Error("The product selection was not saved.");

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_new: selected } : item
        )
      );
      setNotice(`${product.name} ${selected ? "added to" : "removed from"} New Arrivals.`);
    } catch (updateError) {
      setError(getErrorMessage(updateError, "Unable to update this product selection."));
    } finally {
      setSavingProductId("");
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">Homepage New Arrival</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Edit the section heading and choose published products to show. Product images,
          names, descriptions, and prices come from the product catalog.
        </p>
      </header>

      {loadError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}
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
          Loading homepage New Arrival settings…
        </p>
      ) : loadError ? null : (
        <>
          <form
            onSubmit={saveSection}
            className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5"
          >
            <div>
              <h2 className="font-semibold text-[#2b2118]">Section content</h2>
              <p className="mt-1 text-sm text-zinc-500">
                These settings control the heading and visibility on the homepage.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5">
                <Label htmlFor="new-arrival-title">Title</Label>
                <Input
                  id="new-arrival-title"
                  value={draft.title}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, title: event.target.value }))
                  }
                />
              </label>
              <label className="space-y-1.5">
                <Label htmlFor="new-arrival-description">Description</Label>
                <Input
                  id="new-arrival-description"
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      enabled: event.target.checked,
                    }))
                  }
                />
                Show this section on the homepage
              </label>
              <Button type="submit" disabled={savingSection || Boolean(savingProductId)}>
                {savingSection ? "Saving…" : "Save section"}
              </Button>
            </div>
          </form>

          <section className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-[#2b2118]">Choose new arrival products</h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Select published products that have an image. Update product images and details in{" "}
                  <Link href="/admin/products" className="font-medium text-[#a32020] underline">
                    All Products
                  </Link>
                  .
                </p>
              </div>
              <p className="text-sm text-zinc-500">
                {products.filter((product) => product.is_new && product.image_src?.trim()).length} selected
              </p>
            </div>

            {products.length === 0 ? (
              <p className="rounded-lg bg-[#faf6ef] p-4 text-sm text-zinc-500">
                No published products are available yet.
              </p>
            ) : (
              <div className="divide-y divide-[#f1e7dc]">
                {products.map((product) => {
                  const hasImage = Boolean(product.image_src?.trim());
                  return (
                    <div
                      key={product.id}
                      className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <AdminThumb src={product.image_src} alt={product.name} />
                      <div className="min-w-[180px] flex-1">
                        <h3 className="font-medium text-[#2b2118]">{product.name}</h3>
                        <p className="text-xs text-zinc-500">
                          {formatCategory(product.category)} · {formatPrice(product.price)}
                        </p>
                        {!hasImage ? (
                          <p className="mt-1 text-xs text-amber-700">
                            Add an image in All Products before selecting this item.
                          </p>
                        ) : null}
                      </div>
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <input
                          type="checkbox"
                          checked={product.is_new}
                          disabled={!hasImage || Boolean(savingProductId) || savingSection}
                          onChange={(event) =>
                            void setNewArrival(product, event.target.checked)
                          }
                        />
                        Show on homepage
                      </label>
                      {savingProductId === product.id ? (
                        <span role="status" className="text-xs text-zinc-500">
                          Saving…
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
