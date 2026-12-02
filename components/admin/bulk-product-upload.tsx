"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { mediaPublicPath, slugify } from "@/lib/admin/utils";

type Brand = { id: string; name: string };
type Category = { name: string; slug: string };
type FlavourUse = "sauce" | "fruity-sauce" | "syrups" | "powder";
type UploadStatus = "queued" | "uploading" | "done" | "error";
type BulkProduct = {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  category: string;
  flavour_tab: FlavourUse | "";
  brand_id: string;
  description: string;
  sku: string;
  price: string;
  sale_price: string;
  stock: string;
  status: "published" | "draft";
  uploadStatus: UploadStatus;
  error?: string;
};

const maxImageBytes = 15 * 1024 * 1024;
const flavourUses: { value: FlavourUse; label: string }[] = [
  { value: "sauce", label: "Sauce" },
  { value: "fruity-sauce", label: "Fruity Sauce" },
  { value: "syrups", label: "Syrups" },
  { value: "powder", label: "Powdered Mix" },
];
function readFlavourUse(value: string): FlavourUse | "" {
  return flavourUses.find((use) => use.value === value)?.value ?? "";
}
const fallbackProductCategories: Category[] = [
  { name: "Espresso Machines", slug: "espresso_machine" },
  { name: "Grinders", slug: "grinder" },
  { name: "Coffee", slug: "coffee" },
  { name: "Flavours", slug: "flavour" },
];

function titleFromFilename(filename: string) {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function BulkProductUpload() {
  const router = useRouter();
  const previewUrls = useRef(new Map<string, string>());
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState(fallbackProductCategories);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [defaultCategory, setDefaultCategory] = useState("");
  const [defaultFlavourUse, setDefaultFlavourUse] = useState<FlavourUse | "">("");
  const [defaultBrand, setDefaultBrand] = useState("");
  const [items, setItems] = useState<BulkProduct[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(
    () => () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const supabase = createClient();
        const [brandResult, categoryResult] = await Promise.all([
          supabase.from("brands").select("id, name").order("name"),
          supabase
            .from("categories")
            .select("name, slug")
            .eq("kind", "product")
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true }),
        ]);

        if (brandResult.error) throw brandResult.error;
        if (categoryResult.error) throw categoryResult.error;
        if (!active) return;

        setBrands((brandResult.data ?? []) as Brand[]);
        if (categoryResult.data?.length) {
          setCategories(categoryResult.data as Category[]);
        }
      } catch (loadError) {
        if (active) {
          setOptionsError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load product brands and categories."
          );
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    }

    void loadOptions();
    return () => {
      active = false;
    };
  }, []);

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length) return;

    const added = Array.from(fileList).map((file) => {
      const id = crypto.randomUUID();
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.set(id, previewUrl);
      return {
        id,
        file,
        previewUrl,
        name: titleFromFilename(file.name),
        category: defaultCategory,
        flavour_tab: defaultCategory === "flavour" ? defaultFlavourUse : "",
        brand_id: defaultBrand,
        description: "",
        sku: "",
        price: "",
        sale_price: "",
        stock: "0",
        status: "published" as const,
        uploadStatus: "queued" as const,
      };
    });

    setItems((current) => [...current, ...added]);
    setError("");
    setSuccess("");
  }

  function updateItem(id: string, updates: Partial<BulkProduct>) {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...updates, error: undefined } : item
      )
    );
    setError("");
    setSuccess("");
  }

  function applyDefaults() {
    setItems((current) =>
      current.map((item) =>
        item.uploadStatus === "done"
          ? item
          : {
              ...item,
              category: defaultCategory,
              flavour_tab:
                defaultCategory === "flavour" ? defaultFlavourUse : "",
              brand_id: defaultBrand,
              error: undefined,
            }
      )
    );
  }

  function removeItem(id: string) {
    const previewUrl = previewUrls.current.get(id);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrls.current.delete(id);
    }
    setItems((current) => current.filter((item) => item.id !== id));
  }

  async function importProduct(
    supabase: ReturnType<typeof createClient>,
    item: BulkProduct
  ) {
    const bucket = supabase.storage.from("images");
    const safeFileName = item.file.name
      .replace(/[^\w.\-]+/g, "-")
      .toLowerCase()
      .slice(-120);
    const storagePath = `cms/${crypto.randomUUID()}-${safeFileName}`;
    let uploaded = false;
    let mediaSaved = false;
    let productId: string | null = null;

    updateItem(item.id, { uploadStatus: "uploading" });

    try {
      const uploadResult = await bucket.upload(storagePath, item.file, {
        cacheControl: "31536000",
        contentType: item.file.type,
        upsert: false,
      });
      if (uploadResult.error) throw uploadResult.error;
      uploaded = true;

      const imageSrc = mediaPublicPath(storagePath);
      const mediaResult = await supabase.from("media").insert({
        file_name: item.file.name,
        storage_path: storagePath,
        assigned_to: "products",
        alt: item.name,
      });
      if (mediaResult.error) throw mediaResult.error;
      mediaSaved = true;

      const productResult = await supabase
        .from("products")
        .insert({
          name: item.name.trim(),
          slug: slugify(item.name),
          description: item.description.trim() || null,
          category: item.category,
          flavour_tab:
            item.category === "flavour" ? item.flavour_tab || null : null,
          brand_id: item.brand_id || null,
          sku: item.sku.trim() || null,
          price: item.price === "" ? null : Number(item.price),
          sale_price: item.sale_price === "" ? null : Number(item.sale_price),
          stock: Number(item.stock),
          image_src: imageSrc,
          status: item.status,
          is_featured: false,
          is_new: false,
          is_top_seller: false,
        })
        .select("id")
        .single();
      if (productResult.error) throw productResult.error;
      productId = productResult.data.id;

      const imageResult = await supabase.from("product_images").insert({
        product_id: productId,
        image_src: imageSrc,
        alt: item.name.trim(),
        is_primary: true,
        sort_order: 0,
      });
      if (imageResult.error) throw imageResult.error;

      updateItem(item.id, { uploadStatus: "done" });
      return true;
    } catch (uploadError) {
      const cleanupErrors: string[] = [];

      if (productId) {
        const cleanup = await supabase
          .from("products")
          .delete()
          .eq("id", productId);
        if (cleanup.error) cleanupErrors.push(cleanup.error.message);
      }
      if (mediaSaved) {
        const cleanup = await supabase
          .from("media")
          .delete()
          .eq("storage_path", storagePath);
        if (cleanup.error) cleanupErrors.push(cleanup.error.message);
      }
      if (uploaded) {
        const cleanup = await bucket.remove([storagePath]);
        if (cleanup.error) cleanupErrors.push(cleanup.error.message);
      }

      const message =
        uploadError instanceof Error
          ? uploadError.message
          : "The product could not be uploaded.";
      updateItem(item.id, {
        uploadStatus: "error",
        error: [
          message,
          ...cleanupErrors.map((cleanupError) => `Cleanup failed: ${cleanupError}`),
        ].join(" "),
      });
      return false;
    }
  }

  async function uploadProducts(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loadingOptions || optionsError) return;

    const pending = items.filter((item) => item.uploadStatus !== "done");
    if (!pending.length) {
      setError("Choose at least one product image to upload.");
      return;
    }

    const slugCounts = new Map<string, number>();
    pending.forEach((item) => {
      const slug = slugify(item.name);
      if (slug) slugCounts.set(slug, (slugCounts.get(slug) ?? 0) + 1);
    });

    const invalidIds = new Set<string>();
    for (const item of pending) {
      const messages: string[] = [];
      const slug = slugify(item.name);

      if (!item.name.trim()) messages.push("Enter a product name.");
      if (!slug) messages.push("The product name needs letters or numbers.");
      if ((slugCounts.get(slug) ?? 0) > 1) {
        messages.push("This name duplicates another product in the batch.");
      }
      if (!categories.some((category) => category.slug === item.category)) {
        messages.push("Choose a product category.");
      }
      if (item.category === "flavour" && !item.flavour_tab) {
        messages.push(
          "Choose Sauce, Fruity Sauce, Syrups, or Powdered Mix for flavour products."
        );
      }
      if (item.file.size > maxImageBytes) {
        messages.push("Image files must be 15 MB or smaller.");
      }
      if (!item.file.type.startsWith("image/")) {
        messages.push("Choose a valid image file.");
      }
      for (const [label, value] of [
        ["Price", item.price],
        ["Sale price", item.sale_price],
        ["Stock", item.stock],
      ] as const) {
        if (value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
          messages.push(`${label} must be a non-negative number.`);
        }
      }
      if (item.stock !== "" && !Number.isInteger(Number(item.stock))) {
        messages.push("Stock must be a whole number.");
      }

      if (messages.length) {
        invalidIds.add(item.id);
        updateItem(item.id, {
          uploadStatus: "error",
          error: messages.join(" "),
        });
      }
    }

    const validItems = pending.filter((item) => !invalidIds.has(item.id));
    if (!validItems.length) {
      setError("Fix the highlighted product details before uploading.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();
      const slugs = validItems.map((item) => slugify(item.name));
      const { data: existingProducts, error: existingError } = await supabase
        .from("products")
        .select("slug")
        .in("slug", slugs);
      if (existingError) throw existingError;

      const existingSlugs = new Set(
        (existingProducts ?? []).map((product) => product.slug)
      );
      const importableItems = validItems.filter((item) => {
        const slug = slugify(item.name);
        if (!existingSlugs.has(slug)) return true;
        updateItem(item.id, {
          uploadStatus: "error",
          error: `A product with the slug "${slug}" already exists.`,
        });
        return false;
      });

      let importedCount = 0;
      for (const item of importableItems) {
        if (await importProduct(supabase, item)) importedCount += 1;
      }

      if (importedCount) {
        setSuccess(
          `${importedCount} product${importedCount === 1 ? "" : "s"} uploaded.`
        );
        router.refresh();
      }
      if (!importedCount) {
        setError("No products were uploaded. Review the errors below.");
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Unable to check for existing product slugs."
      );
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = items.filter((item) => item.uploadStatus !== "done").length;
  const completedCount = items.filter(
    (item) => item.uploadStatus === "done"
  ).length;

  return (
    <form onSubmit={(event) => void uploadProducts(event)} className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#2b2118]">
            Upload multiple products
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Each selected image becomes a product with its own name, brand, and
            category. You can add extra gallery photos later from Edit product.
          </p>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex h-9 items-center rounded-lg border border-[#eadfce] bg-white px-4 text-sm font-medium text-[#5d5148] hover:bg-[#faf6ef]"
        >
          Back to products
        </Link>
      </header>

      {optionsError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not load brands and categories: {optionsError}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {success}
        </p>
      ) : null}

      <section className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5">
        <div>
          <h2 className="font-serif text-xl">Batch defaults</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Defaults apply to newly selected images. You can change each product
            below.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-[#2b2118]">Category</span>
            <select
              className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
              value={defaultCategory}
              disabled={loadingOptions || Boolean(optionsError) || saving}
              onChange={(event) => setDefaultCategory(event.target.value)}
            >
              <option value="">Choose category</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          {defaultCategory === "flavour" ? (
            <label className="space-y-1.5">
              <span className="text-sm font-medium text-[#2b2118]">Use</span>
              <select
                className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
                value={defaultFlavourUse}
                disabled={loadingOptions || Boolean(optionsError) || saving}
                onChange={(event) =>
                  setDefaultFlavourUse(readFlavourUse(event.target.value))
                }
              >
                <option value="">Choose use</option>
                {flavourUses.map((use) => (
                  <option key={use.value} value={use.value}>
                    {use.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-[#2b2118]">Brand</span>
            <select
              className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
              value={defaultBrand}
              disabled={loadingOptions || Boolean(optionsError) || saving}
              onChange={(event) => setDefaultBrand(event.target.value)}
            >
              <option value="">No brand</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="outline"
            disabled={!items.length || saving}
            onClick={applyDefaults}
          >
            Apply to pending
          </Button>
        </div>
      </section>

      <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#be9f79] bg-[#faf6ef] px-4 text-center text-sm text-[#9b1020]">
        <span className="font-medium">Choose multiple product images</span>
        <span className="mt-1 text-xs text-[#76675a]">
          Image files only, up to 15 MB each.
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={saving || loadingOptions || Boolean(optionsError)}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </label>

      {items.length ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl text-[#2b2118]">
              Product details ({items.length})
            </h2>
            <p className="text-xs text-zinc-500">
              {completedCount} uploaded · {pendingCount} remaining
            </p>
          </div>

          {items.map((item) => (
            <article
              key={item.id}
              className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-4 sm:p-5"
            >
              <div className="flex items-start gap-4">
                <Image
                  src={item.previewUrl}
                  alt=""
                  width={88}
                  height={88}
                  unoptimized
                  className="size-20 rounded-lg border border-[#eadfce] bg-white object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="break-all text-xs text-zinc-500">{item.file.name}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {(item.file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                  <p
                    className={`mt-2 text-xs font-medium ${
                      item.uploadStatus === "done"
                        ? "text-green-700"
                        : item.uploadStatus === "error"
                          ? "text-red-700"
                          : item.uploadStatus === "uploading"
                            ? "text-[#9b1020]"
                            : "text-zinc-500"
                    }`}
                  >
                    {item.uploadStatus === "done"
                      ? "Uploaded"
                      : item.uploadStatus === "uploading"
                        ? "Uploading…"
                        : item.uploadStatus === "error"
                          ? "Needs attention"
                          : "Ready"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving || item.uploadStatus === "done"}
                  onClick={() => removeItem(item.id)}
                >
                  Remove
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Product name *
                  </span>
                  <Input
                    value={item.name}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { name: event.target.value })
                    }
                    required
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Category *
                  </span>
                  <select
                    className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
                    value={item.category}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) => {
                      const category = event.target.value;
                      updateItem(item.id, {
                        category,
                        flavour_tab:
                          category === "flavour" ? item.flavour_tab : "",
                      });
                    }}
                  >
                    <option value="">Choose category</option>
                    {categories.map((category) => (
                      <option key={category.slug} value={category.slug}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                {item.category === "flavour" ? (
                  <label className="space-y-1.5">
                    <span className="text-sm font-medium text-[#2b2118]">
                      Use *
                    </span>
                    <select
                      className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
                      value={item.flavour_tab}
                      disabled={saving || item.uploadStatus === "done"}
                      onChange={(event) =>
                        updateItem(item.id, {
                          flavour_tab: readFlavourUse(event.target.value),
                        })
                      }
                    >
                      <option value="">Choose use</option>
                      {flavourUses.map((use) => (
                        <option key={use.value} value={use.value}>
                          {use.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">Brand</span>
                  <select
                    className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
                    value={item.brand_id}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { brand_id: event.target.value })
                    }
                  >
                    <option value="">No brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Description
                  </span>
                  <textarea
                    className="min-h-20 w-full rounded-lg border border-[#eadfce] px-3 py-2 text-sm"
                    value={item.description}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { description: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">SKU</span>
                  <Input
                    value={item.sku}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { sku: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Regular price
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.price}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { price: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Sale price
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.sale_price}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { sale_price: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Stock
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={item.stock}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, { stock: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium text-[#2b2118]">
                    Publish status
                  </span>
                  <select
                    className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
                    value={item.status}
                    disabled={saving || item.uploadStatus === "done"}
                    onChange={(event) =>
                      updateItem(item.id, {
                        status:
                          event.target.value === "draft" ? "draft" : "published",
                      })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </label>
              </div>

              {item.error ? (
                <p role="alert" className="text-sm text-red-700">
                  {item.error}
                </p>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500">
          Each product image will be saved as its primary catalog image.
        </p>
        <Button
          type="submit"
          disabled={
            saving ||
            loadingOptions ||
            Boolean(optionsError) ||
            !pendingCount
          }
        >
          {saving
            ? "Uploading products…"
            : pendingCount
              ? `Upload ${pendingCount} product${pendingCount === 1 ? "" : "s"}`
              : completedCount
                ? "All selected products uploaded"
                : "Upload products"}
        </Button>
      </footer>
    </form>
  );
}
