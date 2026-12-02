import { brandSlug, grinders } from "@/lib/site";
import {
  productCatalogsBucket,
  readProductCatalogFiles,
  type ProductCatalogFile,
} from "@/lib/product-catalogs";
import { createClient } from "@/lib/supabase/client";

type SeriesKey = "mignon" | "commercial" | "manual";
type GrinderType = "on-demand" | "traditional" | "automatic";
type KnownGrinder = (typeof grinders)[number];

export type GrinderProduct = {
  name: string;
  brand: string;
  series: SeriesKey;
  type: GrinderType;
  uses: readonly string[];
  review_rating: number;
  review_count: number;
  src: string;
  detail?: string;
  imageName?: string;
};

export type GrinderCatalogImage = {
  image_src: string;
  alt: string | null;
  is_primary: boolean;
  sort_order: number;
};

export type GrinderCatalogVariant = {
  name: string;
  color: string | null;
  option_label: string | null;
  price: number | null;
  stock: number;
  image_src: string | null;
  sort_order: number;
  catalog_files: (ProductCatalogFile & { download_url: string })[];
};

export type GrinderTechnicalSpecificationGroup = {
  title: string;
  rows: { label: string; value: string }[];
};

export type GrinderCatalogDetails = {
  description: string | null;
  technicalSpecifications: GrinderTechnicalSpecificationGroup[];
  images: GrinderCatalogImage[];
  variants: GrinderCatalogVariant[];
};

function readTechnicalSpecificationGroups(value: unknown): GrinderTechnicalSpecificationGroup[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((group) => {
    if (!group || typeof group !== "object" || Array.isArray(group)) return [];
    const record = group as Record<string, unknown>;
    if (typeof record.title !== "string" || !Array.isArray(record.rows)) return [];

    const rows = record.rows.flatMap((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) return [];
      const specification = row as Record<string, unknown>;
      if (
        typeof specification.label !== "string" ||
        typeof specification.value !== "string"
      ) {
        return [];
      }
      return [{ label: specification.label, value: specification.value }];
    });

    return [{ title: record.title, rows }];
  });
}

function normalizeFilename(filename: string) {
  return filename
    .replace(/\.(avif|gif|jpe?g|png|webp)$/i, "")
    .replace(/^product-/i, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const knownGrinders = new Map<string, KnownGrinder>(
  grinders.map((item) => [normalizeFilename(item.src.split("/").at(-1) ?? ""), item])
);

function grinderSeries(series: string | null, name: string, known?: KnownGrinder): SeriesKey {
  const normalizedSeries = series?.trim().toLowerCase() ?? "";
  if (normalizedSeries.includes("mignon")) return "mignon";
  if (normalizedSeries.includes("manual") || /baby|hand grinder/i.test(name)) {
    return "manual";
  }
  if (normalizedSeries.includes("commercial")) return "commercial";
  return known?.series ?? "commercial";
}

function grinderType(name: string): GrinderType {
  if (/automatic|auto tamper/i.test(name)) return "automatic";
  if (/traditional|manual|hand grinder|baby grinder/i.test(name)) return "traditional";
  return "on-demand";
}

function grinderBrandName(name: string) {
  return /^eureka(?:\s+1920)?$/i.test(name.trim()) ? "Eureka 1920" : name;
}

export async function loadGrinders(): Promise<GrinderProduct[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("name, image_src, series, uses, review_rating, review_count, brands(name)")
    .eq("category", "grinder")
    .eq("status", "published")
    .order("name", { ascending: true });

  if (error) throw error;

  return ((data ?? []) as {
    name: string;
    image_src: string | null;
    series: string | null;
    uses: string[] | null;
    review_rating: number | string | null;
    review_count: number | null;
    brands: { name: string } | { name: string }[] | null;
  }[]).flatMap((product) => {
    const knownProduct = knownGrinders.get(normalizeFilename(product.name));
    const imageSrc = product.image_src || knownProduct?.src;
    if (!imageSrc) return [];

    const relatedBrand = Array.isArray(product.brands)
      ? product.brands[0]?.name
      : product.brands?.name;
    const series = grinderSeries(product.series, product.name, knownProduct);
    return [{
      name: product.name,
      brand: grinderBrandName(relatedBrand || knownProduct?.brand || "Other"),
      series,
      type: grinderType(product.name),
      uses:
        product.uses?.length
          ? product.uses
          : knownProduct?.uses ??
            (series === "mignon"
              ? ["home", "office", "cafe"]
              : series === "manual"
                ? ["home", "office"]
                : ["cafe", "restaurant", "hotel", "office"]),
      review_rating: Number(product.review_rating) || 0,
      review_count: Number(product.review_count) || 0,
      src: imageSrc,
      detail:
        knownProduct && "detail" in knownProduct ? knownProduct.detail : undefined,
      imageName: imageSrc.split("/").at(-1),
    }];
  });
}

export function grinderProductSlug(product: Pick<GrinderProduct, "brand" | "name">) {
  return `${brandSlug(product.brand)}-${brandSlug(product.name)}`;
}

export async function loadGrinderCatalogDetails(
  productName: string
): Promise<GrinderCatalogDetails | null> {
  const supabase = createClient();
  const { data: catalogProduct, error: productError } = await supabase
    .from("products")
    .select("id, description, technical_specifications")
    .eq("slug", brandSlug(productName))
    .eq("category", "grinder")
    .maybeSingle();

  if (productError) throw productError;
  if (!catalogProduct) return null;

  const [imagesResult, variantsResult] = await Promise.all([
    supabase
      .from("product_images")
      .select("image_src, alt, is_primary, sort_order")
      .eq("product_id", catalogProduct.id)
      .order("sort_order"),
    supabase
      .from("product_variants")
      .select("name, color, option_label, price, stock, image_src, sort_order, catalog_files")
      .eq("product_id", catalogProduct.id)
      .order("sort_order"),
  ]);

  if (imagesResult.error) throw imagesResult.error;
  if (variantsResult.error) throw variantsResult.error;

  return {
    description: catalogProduct.description,
    technicalSpecifications: readTechnicalSpecificationGroups(
      catalogProduct.technical_specifications
    ),
    images: imagesResult.data ?? [],
    variants: (variantsResult.data ?? []).map((variant) => ({
      ...variant,
      catalog_files: readProductCatalogFiles(variant.catalog_files).map((file) => ({
        ...file,
        download_url: supabase.storage
          .from(productCatalogsBucket)
          .getPublicUrl(file.path, { download: file.file_name }).data.publicUrl,
      })),
    })),
  };
}

export function grinderDetail(item: GrinderProduct) {
  if (item.detail) return item.detail;
  if (item.series === "manual") return "Manual Grinder";
  return item.series === "mignon" ? "Mignon Series" : "Commercial Series";
}
