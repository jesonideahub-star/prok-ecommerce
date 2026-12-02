"use client";

import { espressoUseLabels } from "@/lib/site";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mediaPublicPath, slugify } from "@/lib/admin/utils";
import {
  productCatalogsBucket,
  readProductCatalogFiles,
  type ProductCatalogFile,
} from "@/lib/product-catalogs";
import { createClient } from "@/lib/supabase/client";

type Brand = { id: string; name: string };
type Category = { name: string; slug: string };
type Variant = {
  id?: string;
  name: string;
  sku: string;
  size: string;
  color: string;
  option_label: string;
  price: number | "";
  stock: number | "";
  image_src: string;
  catalog_files: (ProductCatalogFile & { download_url: string })[];
};
type VariantRow = Omit<Variant, "catalog_files"> & { catalog_files: unknown };
type SpecificationRow = { label: string; value: string };
type SpecificationGroup = { title: string; rows: SpecificationRow[] };
type ColourGroup = "Standard Colours" | "Special Colours";
type AvailableColour = { name: string; color: string; group: ColourGroup };
type ExtraImage = { id?: string; image_src: string; alt: string; is_primary: boolean };
type EspressoMachineUse = "cafe" | "restaurant" | "home" | "office" | "hotel";
type FlavourUse = "sauce" | "fruity-sauce" | "syrups" | "powder";
type EspressoMachineGroupCount = 1 | 2 | 3;

function readEspressoMachineGroupCount(value: unknown): EspressoMachineGroupCount | "" {
  return value === 1 || value === 2 || value === 3 ? value : "";
}

function selectedEspressoMachineGroupCount(
  value: string
): EspressoMachineGroupCount | "" {
  return value === "1" ? 1 : value === "2" ? 2 : value === "3" ? 3 : "";
}

const espressoMachineUses: EspressoMachineUse[] = [
  "cafe",
  "restaurant",
  "home",
  "office",
  "hotel",
];
const flavourUses: { value: FlavourUse; label: string }[] = [
  { value: "sauce", label: "Sauce" },
  { value: "fruity-sauce", label: "Fruity Sauce" },
  { value: "syrups", label: "Syrups" },
  { value: "powder", label: "Powdered Mix" },
];

const colourGroups: ColourGroup[] = ["Standard Colours", "Special Colours"];

function isColourGroup(value: string): value is ColourGroup {
  return colourGroups.some((group) => group === value);
}

function readSpecificationGroups(value: unknown): SpecificationGroup[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((group) => {
    if (!group || typeof group !== "object") return [];
    const record = group as Record<string, unknown>;
    if (typeof record.title !== "string" || !Array.isArray(record.rows)) return [];

    const rows = record.rows.flatMap((row) => {
      if (!row || typeof row !== "object") return [];
      const specification = row as Record<string, unknown>;
      if (typeof specification.label !== "string" || typeof specification.value !== "string") {
        return [];
      }
      return [{ label: specification.label, value: specification.value }];
    });

    return [{ title: record.title, rows }];
  });
}

function isLikelySpecificationValue(value: string) {
  return (
    /\d/.test(value) ||
    /^(single[- ]phase|pid\b|yes\b|no\b|touchscreen\b|fixed\b|stainless\b|cool-touch\b|automatic\b)/i.test(
      value
    )
  );
}

function parseSpecificationOcrText(text: string): SpecificationRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const rows: SpecificationRow[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const line = rawLine.trim();
    if (/^(technical\s+)?specifications?$/i.test(line)) continue;

    const columns = rawLine
      .trim()
      .split(/\s{2,}/)
      .map((column) => column.trim())
      .filter(Boolean);

    if (columns.length > 1) {
      rows.push({ label: columns[0], value: columns.slice(1).join(" ") });
      continue;
    }

    const previous = rows[rows.length - 1];
    if (/^\([^)]*\)$/.test(line) && previous?.label.toLowerCase().includes("dimension")) {
      previous.label = `${previous.label} ${line}`;
      continue;
    }
    if (/^(or|and|with)\b/i.test(line) && previous) {
      previous.value = `${previous.value} ${line}`.trim();
      continue;
    }

    const nextLine = lines[index + 1]?.trim();
    if (nextLine && isLikelySpecificationValue(nextLine)) {
      rows.push({ label: line, value: nextLine });
      index += 1;
      continue;
    }

    const firstDigit = line.search(/\d/);
    if (firstDigit > 0) {
      rows.push({
        label: line.slice(0, firstDigit).trim(),
        value: line.slice(firstDigit).trim(),
      });
    }
  }

  return rows.filter((row) => row.label && row.value);
}

async function prepareSpecificationImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxDimension = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(3, 2400 / maxDimension);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to prepare this image for text recognition.");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.filter = "grayscale(1) contrast(1.15)";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!image) throw new Error("Unable to prepare this image for text recognition.");
    return image;
  } finally {
    bitmap.close();
  }
}

const emptyVariant = (): Variant => ({
  name: "",
  sku: "",
  size: "",
  color: "",
  option_label: "",
  price: "",
  stock: 0,
  image_src: "",
  catalog_files: [],
});

const fallbackProductCategories: Category[] = [
  { name: "Espresso Machines", slug: "espresso_machine" },
  { name: "Grinders", slug: "grinder" },
  { name: "Coffee", slug: "coffee" },
  { name: "Flavours", slug: "flavour" },
];

export function ProductEditor({ productId }: { productId?: string }) {
  const router = useRouter();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState(fallbackProductCategories);
  const [categoryError, setCategoryError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingProduct, setLoadingProduct] = useState(Boolean(productId));
  const [productReady, setProductReady] = useState(!productId);
  const [savedProductId, setSavedProductId] = useState(productId);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    category: "coffee",
    flavour_tab: "",
    groups: "" as EspressoMachineGroupCount | "",
    uses: [] as string[],
    brand_id: "",
    sku: "",
    price: "" as number | "",
    sale_price: "" as number | "",
    stock: 0 as number | "",
    image_src: "",
    status: "published",
    is_featured: false,
    is_new: false,
    is_top_seller: false,
  });
  const [variants, setVariants] = useState<Variant[]>([]);
  const [specificationGroups, setSpecificationGroups] = useState<SpecificationGroup[]>([]);
  const [processingSpecificationImages, setProcessingSpecificationImages] = useState(false);
  const [specificationOcrProgress, setSpecificationOcrProgress] = useState(0);
  const [specificationOcrStatus, setSpecificationOcrStatus] = useState("");
  const [specificationOcrError, setSpecificationOcrError] = useState("");
  const [availableColours, setAvailableColours] = useState<AvailableColour[]>([]);
  const [images, setImages] = useState<ExtraImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadingCatalogs, setUploadingCatalogs] = useState(false);
  const [catalogFilesToDelete, setCatalogFilesToDelete] = useState<string[]>([]);

  useEffect(() => {
    const supabase = createClient();
    void supabase
      .from("brands")
      .select("id, name")
      .order("name")
      .then(({ data }) => setBrands((data as Brand[]) ?? []));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const { data, error: loadError } = await createClient()
          .from("categories")
          .select("name, slug")
          .eq("kind", "product")
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });

        if (loadError) throw loadError;
        if (active && data?.length) setCategories(data as Category[]);
      } catch (loadError) {
        if (active) {
          setCategoryError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load product categories."
          );
        }
      }
    }

    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!productId) return;
    let active = true;

    async function loadProduct() {
      try {
        const supabase = createClient();
        const { data, error: loadError } = await supabase
          .from("products")
          .select("*")
          .eq("id", productId)
          .single();
        if (loadError) throw loadError;

        const [extras, variantRows] = await Promise.all([
          supabase
            .from("product_images")
            .select("*")
            .eq("product_id", productId)
            .order("sort_order"),
          supabase
            .from("product_variants")
            .select("*")
            .eq("product_id", productId)
            .order("sort_order"),
        ]);
        if (extras.error) throw extras.error;
        if (variantRows.error) throw variantRows.error;
        if (!active) return;

        setForm({
          name: data.name ?? "",
          slug: data.slug ?? "",
          description: data.description ?? "",
          category: data.category ?? "coffee",
          flavour_tab: data.flavour_tab ?? "",
          groups: readEspressoMachineGroupCount(data.groups),
          uses: Array.isArray(data.uses)
            ? data.uses.filter((use: unknown): use is string => typeof use === "string")
            : [],
          brand_id: data.brand_id ?? "",
          sku: data.sku ?? "",
          price: data.price ?? "",
          sale_price: data.sale_price ?? "",
          stock: data.stock ?? 0,
          image_src: data.image_src ?? "",
          status: data.status ?? "published",
          is_featured: Boolean(data.is_featured),
          is_new: Boolean(data.is_new),
          is_top_seller: Boolean(data.is_top_seller),
        });
        setSpecificationGroups(readSpecificationGroups(data.technical_specifications));
        const gallery = (extras.data as ExtraImage[]) ?? [];
        if (gallery.length) {
          setImages(gallery);
        } else if (data.image_src) {
          setImages([{ image_src: data.image_src, alt: data.name ?? "", is_primary: true }]);
        }
        const loadedVariants = ((variantRows.data as VariantRow[]) ?? []).map((variant) => ({
          ...variant,
          catalog_files: readProductCatalogFiles(variant.catalog_files).map((file) => ({
            ...file,
            download_url: supabase.storage
              .from(productCatalogsBucket)
              .getPublicUrl(file.path, { download: file.file_name }).data.publicUrl,
          })),
        }));
        setVariants(loadedVariants.filter((variant) => !isColourGroup(variant.option_label)));
        setAvailableColours(
          loadedVariants.flatMap((variant) =>
            isColourGroup(variant.option_label)
              ? [{
                  name: variant.name,
                  color: variant.color ?? "",
                  group: variant.option_label,
                }]
              : []
          )
        );
        setProductReady(true);
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this product."
          );
        }
      } finally {
        if (active) setLoadingProduct(false);
      }
    }

    void loadProduct();
    return () => {
      active = false;
    };
  }, [productId]);

  async function uploadFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setUploading(true);
    setError("");
    const supabase = createClient();
    const added: ExtraImage[] = [];
    for (const file of Array.from(fileList)) {
      const safe = file.name.replace(/[^\w.\-]+/g, "-").toLowerCase();
      const path = `cms/${Date.now()}-${safe}`;
      const upload = await supabase.storage.from("images").upload(path, file, {
        cacheControl: "31536000",
        upsert: false,
      });
      if (upload.error) {
        setError(upload.error.message);
        continue;
      }
      const src = mediaPublicPath(path);
      await supabase.from("media").insert({
        file_name: file.name,
        storage_path: path,
        assigned_to: "products",
        alt: file.name.replace(/\.[^.]+$/, ""),
      });
      added.push({
        image_src: src,
        alt: file.name.replace(/\.[^.]+$/, ""),
        is_primary: false,
      });
    }
    setImages((current) => {
      const next = [...current, ...added];
      if (next.length && !next.some((item) => item.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return next;
    });
    setUploading(false);
  }

  async function uploadVariantCatalogs(index: number, fileList: FileList | null) {
    if (!fileList?.length || uploadingCatalogs) return;
    if (!variants[index]?.name.trim()) {
      setError("Enter a variant name before uploading its catalog.");
      return;
    }
    setUploadingCatalogs(true);
    setError("");

    const bucket = createClient().storage.from(productCatalogsBucket);
    const uploaded: (ProductCatalogFile & { download_url: string })[] = [];
    const uploadErrors: string[] = [];

    for (const file of Array.from(fileList)) {
      if (!file.name.toLowerCase().endsWith(".pdf") || file.size > 50 * 1024 * 1024) {
        uploadErrors.push(`${file.name}: select a PDF that is 50 MB or smaller.`);
        continue;
      }

      try {
        const signature = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
        if (signature !== "%PDF-") {
          uploadErrors.push(`${file.name}: this file is not a valid PDF.`);
          continue;
        }

        const safeName = file.name.replace(/[^\w.\-]+/g, "-");
        const path = `variants/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await bucket.upload(path, file, {
          cacheControl: "31536000",
          contentType: "application/pdf",
          upsert: false,
        });
        if (uploadError) {
          uploadErrors.push(`${file.name}: ${uploadError.message}`);
          continue;
        }
        uploaded.push({
          path,
          file_name: file.name,
          download_url: bucket.getPublicUrl(path, { download: file.name }).data.publicUrl,
        });
      } catch (uploadError) {
        uploadErrors.push(
          `${file.name}: ${
            uploadError instanceof Error ? uploadError.message : "The PDF upload failed."
          }`
        );
      }
    }

    if (uploaded.length) {
      setVariants((current) =>
        current.map((variant, variantIndex) =>
          variantIndex === index
            ? { ...variant, catalog_files: [...variant.catalog_files, ...uploaded] }
            : variant
        )
      );
    }
    if (uploadErrors.length) setError(uploadErrors.join(" "));
    setUploadingCatalogs(false);
  }

  async function importSpecificationImages(fileList: FileList | null) {
    if (!fileList?.length || processingSpecificationImages) return;

    const files = Array.from(fileList);
    const validFiles = files.filter(
      (file) => file.type.startsWith("image/") && file.size <= 25 * 1024 * 1024
    );
    const rejectedFiles = files.filter((file) => !validFiles.includes(file));
    const failures = rejectedFiles.map((file) =>
      file.type.startsWith("image/")
        ? `${file.name} is larger than 25 MB.`
        : `${file.name} is not an image file.`
    );

    if (!validFiles.length) {
      setSpecificationOcrError(
        failures.join(" ") || "Choose an image containing a specification table."
      );
      return;
    }

    setProcessingSpecificationImages(true);
    setSpecificationOcrProgress(0);
    setSpecificationOcrStatus("Preparing text recognition…");
    setSpecificationOcrError("");

    let terminateOcrWorker: (() => Promise<unknown>) | null = null;
    const importedGroups: SpecificationGroup[] = [];
    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: ({ status, progress }) => {
          setSpecificationOcrStatus(status);
          setSpecificationOcrProgress(Math.round(progress * 100));
        },
      });
      terminateOcrWorker = () => worker.terminate();
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_COLUMN,
        preserve_interword_spaces: "1",
        user_defined_dpi: "300",
      });

      for (const [index, file] of validFiles.entries()) {
        setSpecificationOcrStatus(`Reading ${file.name} (${index + 1}/${validFiles.length})…`);
        setSpecificationOcrProgress(0);
        try {
          const image = await prepareSpecificationImage(file);
          const { data } = await worker.recognize(image);
          const rows = parseSpecificationOcrText(data.text);
          if (!rows.length) {
            failures.push(
              `${file.name}: no specification rows were recognized. Try a sharper, well-lit image.`
            );
            continue;
          }

          const heading = data.text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .find((line) => /^specifications?$/i.test(line));
          importedGroups.push({
            title: heading || "Specifications",
            rows,
          });
        } catch (imageError) {
          failures.push(
            `${file.name}: ${
              imageError instanceof Error
                ? imageError.message
                : "Text recognition failed."
            }`
          );
        }
      }

      if (importedGroups.length) {
        setSpecificationGroups((groups) => [...groups, ...importedGroups]);
      }
      if (failures.length) setSpecificationOcrError(failures.join(" "));
    } catch (ocrError) {
      setSpecificationOcrError(
        ocrError instanceof Error
          ? ocrError.message
          : "Unable to recognize text in the selected image."
      );
    } finally {
      if (terminateOcrWorker) {
        try {
          await terminateOcrWorker();
        } catch (terminationError) {
          setSpecificationOcrError((current) =>
            [
              current,
              terminationError instanceof Error
                ? terminationError.message
                : "Text recognition did not shut down cleanly.",
            ]
              .filter(Boolean)
              .join(" ")
          );
        }
      }
      setProcessingSpecificationImages(false);
      setSpecificationOcrStatus("");
      setSpecificationOcrProgress(0);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (
      saving ||
      uploading ||
      uploadingCatalogs ||
      processingSpecificationImages ||
      loadingProduct ||
      !productReady
    ) return;
    setSaving(true);
    setError("");
    try {
      const supabase = createClient();
      const gallery = images.filter((item) => item.image_src);
      const primary = gallery.find((item) => item.is_primary) ?? gallery[0];
      const payload = {
        name: form.name,
        slug: form.slug || slugify(form.name),
        description: form.description || null,
        technical_specifications: specificationGroups
          .map((group) => ({
            title: group.title.trim(),
            rows: group.rows
              .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
              .filter((row) => row.label && row.value),
          }))
          .filter((group) => group.title && group.rows.length > 0),
        category: form.category,
        flavour_tab:
          form.category === "flavour" ? form.flavour_tab || null : null,
        groups:
          form.category === "espresso_machine" && form.groups !== ""
            ? form.groups
            : null,
        uses: form.category === "espresso_machine" ? form.uses : [],
        brand_id: form.brand_id || null,
        sku: form.sku || null,
        price: form.price === "" ? null : Number(form.price),
        sale_price: form.sale_price === "" ? null : Number(form.sale_price),
        stock: form.stock === "" ? 0 : Number(form.stock),
        image_src: primary?.image_src || form.image_src || null,
        status: form.status,
        is_featured: form.is_featured,
        is_new: form.is_new,
        is_top_seller: form.is_top_seller,
      };

      let id = savedProductId;
      if (id) {
        const { data, error: saveError } = await supabase
          .from("products")
          .update(payload)
          .eq("id", id)
          .select("id")
          .single();
        if (saveError) throw saveError;
        id = data.id;
      } else {
        const { data, error: saveError } = await supabase
          .from("products")
          .insert(payload)
          .select("id")
          .single();
        if (saveError) throw saveError;
        id = data.id;
        setSavedProductId(id);
      }

      const { error: deleteImagesError } = await supabase
        .from("product_images")
        .delete()
        .eq("product_id", id);
      if (deleteImagesError) throw deleteImagesError;
      if (gallery.length) {
        const { error: saveImagesError } = await supabase
          .from("product_images")
          .insert(
            gallery.map((item, index) => ({
              product_id: id,
              image_src: item.image_src,
              alt: item.alt,
              is_primary: item.is_primary || index === 0,
              sort_order: index,
            }))
          );
        if (saveImagesError) throw saveImagesError;
      }

      const { error: deleteVariantsError } = await supabase
        .from("product_variants")
        .delete()
        .eq("product_id", id);
      if (deleteVariantsError) throw deleteVariantsError;
      const savedVariants = [
        ...variants
          .filter((item) => item.name.trim())
          .map((item, index) => ({
            product_id: id,
            name: item.name,
            sku: item.sku || null,
            size: item.size || null,
            color: item.color || null,
            option_label: item.option_label || null,
            price: item.price === "" ? null : Number(item.price),
            stock: item.stock === "" ? 0 : Number(item.stock),
            image_src: item.image_src || null,
            catalog_files: item.catalog_files.map(({ path, file_name }) => ({ path, file_name })),
            sort_order: index,
          })),
        ...availableColours
          .filter((colour) => colour.name.trim())
          .map((colour, index) => ({
            product_id: id,
            name: colour.name.trim(),
            sku: null,
            size: null,
            color: colour.color.trim() || null,
            option_label: colour.group,
            price: null,
            stock: 0,
            image_src: null,
            catalog_files: [],
            sort_order: variants.length + index,
          })),
      ];
      if (savedVariants.length) {
        const { error: saveVariantsError } = await supabase
          .from("product_variants")
          .insert(savedVariants);
        if (saveVariantsError) throw saveVariantsError;
      }

      if (catalogFilesToDelete.length) {
        const { error: deleteCatalogFilesError } = await supabase.storage
          .from(productCatalogsBucket)
          .remove(catalogFilesToDelete);
        if (deleteCatalogFilesError) throw deleteCatalogFilesError;
      }

      router.push("/admin/products");
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not save product."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-[#2b2118]">{productId ? "Edit product" : "Add product"}</h1>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving || uploading || uploadingCatalogs}
            onClick={() => router.push("/admin/products")}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={
              saving ||
              uploading ||
              uploadingCatalogs ||
              processingSpecificationImages ||
              loadingProduct ||
              !productReady
            }
          >
            {loadingProduct ? "Loading…" : saving ? "Saving…" : "Save product"}
          </Button>
        </div>
      </div>
      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {categoryError ? (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Product categories could not be loaded: {categoryError}
        </p>
      ) : null}

      <section className="grid gap-4 rounded-xl border border-[#eadfce] bg-white p-5 md:grid-cols-2">
        <h2 className="md:col-span-2 font-serif text-xl">Details</h2>
        <label className="space-y-1.5">
          <Label>Product name</Label>
          <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        </label>
        <label className="space-y-1.5">
          <Label>Slug</Label>
          <Input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
        </label>
        <label className="md:col-span-2 space-y-1.5">
          <Label>Description</Label>
          <textarea
            className="min-h-28 w-full rounded-lg border border-[#eadfce] px-3 py-2 text-sm"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </label>
        <label className="space-y-1.5">
          <Label>Category</Label>
          <select
            className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
            value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}
          >
            {!categories.some((category) => category.slug === form.category) ? (
              <option value={form.category}>{form.category.replaceAll("_", " ")}</option>
            ) : null}
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        {form.category === "flavour" ? (
          <label className="space-y-1.5">
            <Label>Use</Label>
            <select
              className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
              value={form.flavour_tab}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  flavour_tab: event.target.value,
                }))
              }
              required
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
          <Label>Brand</Label>
          <select
            className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
            value={form.brand_id}
            onChange={(event) => setForm({ ...form, brand_id: event.target.value })}
          >
            <option value="">None</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </label>
        {form.category === "espresso_machine" ? (
          <label className="space-y-1.5">
            <Label>Group configuration</Label>
            <select
              className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
              value={form.groups}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  groups: selectedEspressoMachineGroupCount(event.target.value),
                }))
              }
            >
              <option value="">Not specified</option>
              <option value="1">Single group</option>
              <option value="2">2 groups</option>
              <option value="3">3 groups</option>
            </select>
          </label>
        ) : null}
        {form.category === "espresso_machine" ? (
          <fieldset className="space-y-2 md:col-span-2">
            <legend className="text-sm font-medium text-[#2b2118]">
              Espresso machine uses
            </legend>
            <p className="text-xs text-zinc-500">
              Select where this machine is suitable. These options also filter the espresso machine catalog.
            </p>
            <div className="flex flex-wrap gap-3">
              {espressoMachineUses.map((use) => (
                <label key={use} className="flex items-center gap-2 text-sm text-[#5d5148]">
                  <input
                    type="checkbox"
                    checked={form.uses.includes(use)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        uses: event.target.checked
                          ? [...new Set([...current.uses, use])]
                          : current.uses.filter((item) => item !== use),
                      }))
                    }
                  />
                  {espressoUseLabels[use]}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <label className="space-y-1.5">
          <Label>SKU</Label>
          <Input value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} />
        </label>
        <label className="space-y-1.5">
          <Label>Status</Label>
          <select
            className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
            value={form.status}
            onChange={(event) => setForm({ ...form, status: event.target.value })}
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </label>
        <label className="space-y-1.5">
          <Label>Regular price</Label>
          <Input type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value === "" ? "" : Number(event.target.value) })} />
        </label>
        <label className="space-y-1.5">
          <Label>Sale price</Label>
          <Input type="number" value={form.sale_price} onChange={(event) => setForm({ ...form, sale_price: event.target.value === "" ? "" : Number(event.target.value) })} />
        </label>
        <label className="space-y-1.5">
          <Label>Inventory / stock</Label>
          <Input type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value === "" ? "" : Number(event.target.value) })} />
        </label>
        <div className="flex flex-wrap gap-4 pt-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_featured} onChange={(event) => setForm({ ...form, is_featured: event.target.checked })} />
            Featured product
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_new} onChange={(event) => setForm({ ...form, is_new: event.target.checked })} />
            New
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_top_seller} onChange={(event) => setForm({ ...form, is_top_seller: event.target.checked })} />
            Top seller
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl">Product images</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Upload several photos at once. Mark one as primary for the catalog thumbnail.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-[#d0122d] px-3 text-sm text-white">
              {uploading ? "Uploading…" : "Upload images"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={uploading}
                onChange={(event) => {
                  void uploadFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => setImages((value) => [...value, { image_src: "", alt: "", is_primary: false }])}
            >
              Add image slot
            </Button>
          </div>
        </div>
        {images.length === 0 ? (
          <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#be9f79] bg-[#faf6ef] px-4 text-center text-sm text-[#9b1020]">
            <span className="font-medium">Drop or choose multiple images</span>
            <span className="mt-1 text-xs text-zinc-500">JPG, PNG, or WebP. First upload becomes the primary image.</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={uploading}
              onChange={(event) => {
                void uploadFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {images.map((image, index) => (
              <div key={`${image.image_src}-${index}`} className="grid gap-3 rounded-lg border border-[#eadfce] p-3">
                <MediaPicker
                  label={image.is_primary ? `Image ${index + 1} (primary)` : `Image ${index + 1}`}
                  value={image.image_src}
                  assignedTo="products"
                  onChange={(image_src) =>
                    setImages((value) => value.map((item, i) => (i === index ? { ...item, image_src } : item)))
                  }
                />
                <label className="block space-y-1.5">
                  <Label>Alt text</Label>
                  <Input
                    value={image.alt}
                    onChange={(event) =>
                      setImages((value) => value.map((item, i) => (i === index ? { ...item, alt: event.target.value } : item)))
                    }
                  />
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="mr-auto flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={image.is_primary}
                      onChange={(event) =>
                        setImages((value) =>
                          value.map((item, i) => ({ ...item, is_primary: i === index ? event.target.checked : false }))
                        )
                      }
                    />
                    Primary image
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={index === 0}
                    onClick={() =>
                      setImages((value) => {
                        const next = [...value];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        return next;
                      })
                    }
                  >
                    Move up
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={index === images.length - 1}
                    onClick={() =>
                      setImages((value) => {
                        const next = [...value];
                        [next[index + 1], next[index]] = [next[index], next[index + 1]];
                        return next;
                      })
                    }
                  >
                    Move down
                  </Button>
                  <Button type="button" variant="destructive" size="sm" onClick={() => setImages((value) => value.filter((_, i) => i !== index))}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl">Technical Specifications</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Organize specifications into groups, or import rows from a table image.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label
              className={`inline-flex h-9 cursor-pointer items-center rounded-md bg-[#d0122d] px-3 text-sm font-medium text-white transition hover:bg-[#a91229] ${
                processingSpecificationImages ? "pointer-events-none opacity-60" : ""
              }`}
            >
              {processingSpecificationImages ? "Reading image…" : "Upload specification images"}
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label="Upload specification table images"
                className="sr-only"
                disabled={processingSpecificationImages}
                onChange={(event) => {
                  void importSpecificationImages(event.currentTarget.files);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={processingSpecificationImages}
              onClick={() =>
                setSpecificationGroups((groups) => [...groups, { title: "", rows: [{ label: "", value: "" }] }])
              }
            >
              Add group
            </Button>
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          Select JPG, PNG, or WebP images up to 25 MB. Text is recognized in your
          browser and the image is not added to the product gallery. Review the
          extracted rows before saving.
        </p>
        {processingSpecificationImages ? (
          <div role="status" aria-live="polite" className="space-y-2 rounded-lg bg-[#faf6ef] p-3 text-sm text-[#5d5148]">
            <p>{specificationOcrStatus || "Reading specification image…"}</p>
            <progress
              aria-label="Specification image recognition progress"
              value={specificationOcrProgress}
              max={100}
              className="h-2 w-full accent-[#d0122d]"
            />
          </div>
        ) : null}
        {specificationOcrError ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {specificationOcrError}
          </p>
        ) : null}
        {specificationGroups.map((group, groupIndex) => (
          <div key={groupIndex} className="space-y-3 rounded-lg border border-[#eadfce] p-3">
            <div className="flex items-center gap-2">
              <Input
                aria-label="Specification group name"
                placeholder="Group name (e.g. BURRS)"
                value={group.title}
                onChange={(event) =>
                  setSpecificationGroups((groups) =>
                    groups.map((item, index) =>
                      index === groupIndex ? { ...item, title: event.target.value } : item
                    )
                  )
                }
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() =>
                  setSpecificationGroups((groups) => groups.filter((_, index) => index !== groupIndex))
                }
              >
                Remove group
              </Button>
            </div>
            {group.rows.map((row, rowIndex) => (
              <div key={rowIndex} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  aria-label="Specification label"
                  placeholder="Specification"
                  value={row.label}
                  onChange={(event) =>
                    setSpecificationGroups((groups) =>
                      groups.map((item, index) =>
                        index === groupIndex
                          ? {
                              ...item,
                              rows: item.rows.map((specification, specificationIndex) =>
                                specificationIndex === rowIndex
                                  ? { ...specification, label: event.target.value }
                                  : specification
                              ),
                            }
                          : item
                      )
                    )
                  }
                />
                <Input
                  aria-label="Specification value"
                  placeholder="Value"
                  value={row.value}
                  onChange={(event) =>
                    setSpecificationGroups((groups) =>
                      groups.map((item, index) =>
                        index === groupIndex
                          ? {
                              ...item,
                              rows: item.rows.map((specification, specificationIndex) =>
                                specificationIndex === rowIndex
                                  ? { ...specification, value: event.target.value }
                                  : specification
                              ),
                            }
                          : item
                      )
                    )
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={group.rows.length === 1}
                  onClick={() =>
                    setSpecificationGroups((groups) =>
                      groups.map((item, index) =>
                        index === groupIndex
                          ? { ...item, rows: item.rows.filter((_, i) => i !== rowIndex) }
                          : item
                      )
                    )
                  }
                >
                  Remove row
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setSpecificationGroups((groups) =>
                  groups.map((item, index) =>
                    index === groupIndex
                      ? { ...item, rows: [...item.rows, { label: "", value: "" }] }
                      : item
                  )
                )
              }
            >
              Add specification
            </Button>
          </div>
        ))}
      </section>

      <section className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5">
        <div>
          <h2 className="font-serif text-xl">Available Colours</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Add colour names and optional CSS colour values for the product page swatches.
          </p>
        </div>
        {colourGroups.map((group) => {
          const groupColours = availableColours
            .map((colour, index) => ({ colour, index }))
            .filter(({ colour }) => colour.group === group);

          return (
            <div key={group} className="space-y-2 rounded-lg border border-[#eadfce] p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{group}</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAvailableColours((colours) => [...colours, { name: "", color: "", group }])
                  }
                >
                  Add colour
                </Button>
              </div>
              {groupColours.map(({ colour, index }) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Input
                    aria-label={`${group} colour name`}
                    placeholder="Colour name"
                    value={colour.name}
                    onChange={(event) =>
                      setAvailableColours((colours) =>
                        colours.map((item, i) =>
                          i === index ? { ...item, name: event.target.value } : item
                        )
                      )
                    }
                  />
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-6 shrink-0 rounded-full border border-zinc-300"
                      style={{ backgroundColor: colour.color || "transparent" }}
                    />
                    <Input
                      aria-label={`${group} colour value`}
                      placeholder="Colour value (e.g. #262626)"
                      value={colour.color}
                      onChange={(event) =>
                        setAvailableColours((colours) =>
                          colours.map((item, i) =>
                            i === index ? { ...item, color: event.target.value } : item
                          )
                        )
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      setAvailableColours((colours) => colours.filter((_, i) => i !== index))
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          );
        })}
      </section>

      <section className="space-y-3 rounded-xl border border-[#eadfce] bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl">Variants</h2>
          <Button
            type="button"
            variant="outline"
            disabled={saving || uploadingCatalogs}
            onClick={() => setVariants((value) => [...value, emptyVariant()])}
          >
            Add variant
          </Button>
        </div>
        {variants.map((variant, index) => (
          <div key={index} className="grid gap-3 rounded-lg border border-[#eadfce] p-3 md:grid-cols-3">
            <Input placeholder="Variant name" value={variant.name} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)))} />
            <Input placeholder="Variant SKU" value={variant.sku} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, sku: event.target.value } : item)))} />
            <Input placeholder="Size" value={variant.size} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, size: event.target.value } : item)))} />
            <Input placeholder="Color" value={variant.color} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, color: event.target.value } : item)))} />
            <Input placeholder="Other option" value={variant.option_label} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, option_label: event.target.value } : item)))} />
            <Input type="number" placeholder="Price" value={variant.price} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, price: event.target.value === "" ? "" : Number(event.target.value) } : item)))} />
            <Input type="number" placeholder="Stock" value={variant.stock} onChange={(event) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, stock: event.target.value === "" ? "" : Number(event.target.value) } : item)))} />
            <div className="md:col-span-3">
              <MediaPicker
                label="Variant image"
                value={variant.image_src}
                assignedTo="products"
                onChange={(image_src) => setVariants((value) => value.map((item, i) => (i === index ? { ...item, image_src } : item)))}
              />
            </div>
            <div className="space-y-2 md:col-span-3">
              <div>
                <Label>Variant PDF catalogs</Label>
                <p className="mt-1 text-xs text-zinc-500">
                  Upload PDF files up to 50 MB. Saved catalogs can be downloaded here and from the product page.
                </p>
              </div>
              <Input
                type="file"
                accept=".pdf,application/pdf"
                multiple
                aria-label="Upload variant PDF catalogs"
                disabled={saving || uploadingCatalogs}
                onChange={(event) => {
                  void uploadVariantCatalogs(index, event.currentTarget.files);
                  event.currentTarget.value = "";
                }}
              />
              {uploadingCatalogs ? (
                <p role="status" className="text-sm text-zinc-500">Uploading catalog PDFs…</p>
              ) : null}
              {variant.catalog_files.length ? (
                <ul className="space-y-2">
                  {variant.catalog_files.map((file, fileIndex) => (
                    <li
                      key={file.path}
                      className="flex flex-wrap items-center gap-3 rounded-lg border border-[#eadfce] px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 flex-1 truncate">{file.file_name}</span>
                      <a
                        href={file.download_url}
                        className="font-medium text-[#d0122d] underline"
                      >
                        Download PDF
                      </a>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={saving || uploadingCatalogs}
                        onClick={() => {
                          setCatalogFilesToDelete((paths) =>
                            paths.includes(file.path) ? paths : [...paths, file.path]
                          );
                          setVariants((current) =>
                            current.map((item, variantIndex) =>
                              variantIndex === index
                                ? {
                                    ...item,
                                    catalog_files: item.catalog_files.filter(
                                      (_, currentFileIndex) => currentFileIndex !== fileIndex
                                    ),
                                  }
                                : item
                            )
                          );
                        }}
                      >
                        Remove PDF
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={saving || uploadingCatalogs}
              onClick={() => {
                const removedPaths = variant.catalog_files.map((file) => file.path);
                setCatalogFilesToDelete((paths) => [...new Set([...paths, ...removedPaths])]);
                setVariants((value) => value.filter((_, i) => i !== index));
              }}
            >
              Remove variant
            </Button>
          </div>
        ))}
      </section>
    </form>
  );
}
