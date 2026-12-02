"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { espressoUseLabels } from "@/lib/site";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  flavour_tab: string | null;
  groups: number | null;
  uses: string[] | null;
  brands: { name: string } | { name: string }[] | null;
  price: number | null;
  sale_price: number | null;
  stock: number;
  status: string;
  image_src: string | null;
};

type ProductCategory = "espresso_machine" | "grinder" | "coffee" | "flavour";
const espressoMachineUseValues = [
  "cafe",
  "restaurant",
  "home",
  "office",
  "hotel",
] as const;
type EspressoMachineUse = (typeof espressoMachineUseValues)[number];
const flavourUseCases = [
  { value: "sauce", label: "Sauce" },
  { value: "fruity-sauce", label: "Fruity Sauce" },
  { value: "syrups", label: "Syrups" },
  { value: "powder", label: "Powdered Mix" },
] as const;
type FlavourUse = (typeof flavourUseCases)[number]["value"];
type ProductUseFilter = "all" | EspressoMachineUse | FlavourUse;
const espressoMachineUseCases = espressoMachineUseValues.map((value) => ({
  value,
  label: espressoUseLabels[value],
}));
const pulyCaffBrand = "Pulycaff";
const espressoMachineBrandNames = [
  "Casadio",
  "Didiesse",
  "La Nuova Era",
  "Slayer",
];

const productCategories: {
  value: "all" | ProductCategory;
  label: string;
}[] = [
  { value: "all", label: "All Products" },
  { value: "espresso_machine", label: "Espresso Machines" },
  { value: "grinder", label: "Grinders" },
  { value: "coffee", label: "Coffee" },
  { value: "flavour", label: "Flavours" },
];

function categoryLabel(category: string) {
  return (
    productCategories.find((item) => item.value === category)?.label ??
    category.replaceAll("_", " ")
  );
}

function selectedProductCategory(value?: string): "all" | ProductCategory {
  return productCategories.find((category) => category.value === value)?.value ?? "all";
}

function selectedEspressoMachineUse(value?: string): "all" | EspressoMachineUse {
  return (
    espressoMachineUseCases.find((use) => use.value === value)?.value ?? "all"
  );
}

function selectedFlavourUse(value?: string): "all" | FlavourUse {
  return flavourUseCases.find((use) => use.value === value)?.value ?? "all";
}

function isFlavourUse(value: string): value is FlavourUse {
  return flavourUseCases.some((option) => option.value === value);
}

function isEspressoMachineUse(value: string): value is EspressoMachineUse {
  return espressoMachineUseValues.some((option) => option === value);
}

function productHasUse(product: Product, use: EspressoMachineUse) {
  return product.uses?.some((value) => value.trim().toLowerCase() === use) ?? false;
}

function productMatchesUse(product: Product, use: ProductUseFilter) {
  if (isFlavourUse(use)) {
    return product.flavour_tab === use;
  }
  if (isEspressoMachineUse(use)) return productHasUse(product, use);
  return true;
}

function flavourUseLabel(value: string | null) {
  return flavourUseCases.find((use) => use.value === value)?.label ?? "Use not assigned";
}

function productUseLabel(value: ProductUseFilter) {
  if (isEspressoMachineUse(value)) return espressoUseLabels[value];
  const flavourUse = flavourUseCases.find((use) => use.value === value);
  return flavourUse?.label ?? "";
}

function productBrandLabel(product: Product) {
  const brand = Array.isArray(product.brands)
    ? product.brands[0]
    : product.brands;

  return brand?.name ? canonicalBrandName(brand.name) : product.category === "espresso_machine" ? "Not assigned" : "—";
}

function productBrandValue(product: Product) {
  const brand = Array.isArray(product.brands)
    ? product.brands[0]
    : product.brands;

  return brand?.name?.trim() ? canonicalBrandName(brand.name) : "Not assigned";
}

function canonicalBrandName(name: string) {
  const normalizedName = name.trim().replace(/\s+/g, " ").toLowerCase();
  if (normalizedName === "puly caff" || normalizedName === "pulycaff") {
    return pulyCaffBrand;
  }
  if (normalizedName === "dediese" || normalizedName === "didiese") {
    return "Didiesse";
  }
  if (normalizedName === "doge") return "Doge";
  return name.trim();
}

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

export function ProductsPage({
  initialCategory,
  initialBrand,
  initialUse,
  basePath = "/admin/products",
  pageTitle = "Products",
  pageDescription = "Add, edit, publish, and remove products from the catalog.",
}: {
  initialCategory?: string;
  initialBrand?: string;
  initialUse?: string;
  basePath?: string;
  pageTitle?: string;
  pageDescription?: string;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const categoryFilter = selectedProductCategory(initialCategory);
  const brandFilter = initialBrand ? canonicalBrandName(initialBrand) : "all";
  const useFilter: ProductUseFilter =
    categoryFilter === "espresso_machine"
      ? selectedEspressoMachineUse(initialUse)
      : categoryFilter === "flavour"
        ? selectedFlavourUse(initialUse)
        : "all";
  const useOptions =
    categoryFilter === "espresso_machine"
      ? espressoMachineUseCases
      : categoryFilter === "flavour"
        ? flavourUseCases
        : [];
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const categoryProducts =
    categoryFilter === "all"
      ? products
      : products.filter((product) => product.category === categoryFilter);
  const useFilteredProducts =
    useFilter === "all"
      ? categoryProducts
      : categoryProducts.filter((product) =>
          productMatchesUse(product, useFilter)
        );
  const brandOptionSet = new Set(
    categoryProducts.map((product) => productBrandValue(product))
  );
  if (categoryFilter === "espresso_machine") {
    espressoMachineBrandNames.forEach((brand) =>
      brandOptionSet.add(canonicalBrandName(brand))
    );
    brandOptionSet.delete("Doge");
  }
  const brandOptions = [...brandOptionSet].sort((a, b) => a.localeCompare(b));
  const visibleProducts =
    brandFilter === "all"
      ? useFilteredProducts
      : categoryProducts.filter(
          (product) =>
            productBrandValue(product) === brandFilter &&
            (useFilter === "all" || productMatchesUse(product, useFilter))
        );

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const { data, error: loadError } = await createClient()
          .from("products")
          .select("id, name, slug, category, flavour_tab, groups, uses, price, sale_price, stock, status, image_src, brands(name)")
          .order("name", { ascending: true });

        if (loadError) throw loadError;
        if (active) setProducts((data ?? []) as Product[]);
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load products from Supabase."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  function updateProductFilters(
    nextCategory: "all" | ProductCategory,
    nextBrand: string,
    nextUse: ProductUseFilter
  ) {
    const params = new URLSearchParams();
    if (nextCategory !== "all") params.set("category", nextCategory);
    if (nextBrand !== "all") params.set("brand", nextBrand);
    if (
      nextCategory === "espresso_machine" &&
      espressoMachineUseCases.some((use) => use.value === nextUse)
    ) {
      params.set("use", nextUse);
    } else if (
      nextCategory === "flavour" &&
      flavourUseCases.some((use) => use.value === nextUse)
    ) {
      params.set("use", nextUse);
    }
    const query = params.toString();
    router.replace(
      query ? `${basePath}?${query}` : basePath,
      { scroll: false }
    );
  }

  async function deleteProduct() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setError("");
    try {
      const { error: deleteError } = await createClient()
        .from("products")
        .delete()
        .eq("id", deleteTarget.id)
        .select("id")
        .single();

      if (deleteError) throw deleteError;
      setProducts((current) =>
        current.filter((product) => product.id !== deleteTarget.id)
      );
      updateProductFilters(categoryFilter, "all", useFilter);
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this product."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#2b2118]">{pageTitle}</h1>
          <p className="mt-1 text-sm text-zinc-500">{pageDescription}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/products/bulk-upload"
            className="inline-flex h-9 items-center rounded-lg border border-[#d0122d] bg-white px-4 text-sm font-medium text-[#a91020] transition hover:bg-[#fff3f4]"
          >
            Upload multiple
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex h-9 items-center rounded-lg bg-[#d0122d] px-4 text-sm font-medium text-white transition hover:bg-[#a91020]"
          >
            Add product
          </Link>
        </div>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="space-y-2 rounded-xl border border-[#eadfce] bg-white p-2">
        <div
          role="group"
          aria-label="Filter products by category"
          className="flex gap-2 overflow-x-auto"
        >
          {productCategories.map((category) => {
            const count =
              category.value === "all"
                ? products.length
                : products.filter(
                    (product) => product.category === category.value
                  ).length;
            const selected = categoryFilter === category.value;

            return (
              <button
                key={category.value}
                type="button"
                aria-pressed={selected}
                onClick={() => updateProductFilters(category.value, "all", "all")}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  selected
                    ? "bg-[#d0122d] text-white"
                    : "text-[#5d5148] hover:bg-[#faf6ef]"
                }`}
              >
                {category.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    selected ? "bg-white/20" : "bg-[#f4eee5]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <div
          role="group"
          aria-label="Filter products by brand"
          className="flex gap-2 overflow-x-auto border-t border-[#f1e7dc] pt-2"
        >
          <span className="flex shrink-0 items-center px-2 text-xs font-semibold text-[#9b1020]">
            Brand
          </span>
          <button
            type="button"
            aria-pressed={brandFilter === "all"}
            onClick={() => updateProductFilters(categoryFilter, "all", useFilter)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              brandFilter === "all"
                ? "bg-[#d0122d] text-white"
                : "text-[#5d5148] hover:bg-[#faf6ef]"
            }`}
          >
            All Brands
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                brandFilter === "all" ? "bg-white/20" : "bg-[#f4eee5]"
              }`}
            >
              {useFilteredProducts.length}
            </span>
          </button>
          {brandOptions.map((brand) => {
            const selected = brandFilter === brand;
            const count = useFilteredProducts.filter(
              (product) => productBrandValue(product) === brand
            ).length;

            return (
              <button
                key={brand}
                type="button"
                aria-pressed={selected}
                onClick={() => updateProductFilters(categoryFilter, brand, useFilter)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  selected
                    ? "bg-[#d0122d] text-white"
                    : "text-[#5d5148] hover:bg-[#faf6ef]"
                }`}
              >
                {brand}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    selected ? "bg-white/20" : "bg-[#f4eee5]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        {useOptions.length ? (
          <div
            role="group"
            aria-label={`Filter ${categoryLabel(categoryFilter).toLowerCase()} by use`}
            className="flex gap-2 overflow-x-auto border-t border-[#f1e7dc] pt-2"
          >
            <span className="flex shrink-0 items-center px-2 text-xs font-semibold text-[#9b1020]">
              Use
            </span>
            <button
              type="button"
              aria-pressed={useFilter === "all"}
              onClick={() =>
                updateProductFilters(categoryFilter, brandFilter, "all")
              }
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                useFilter === "all"
                  ? "bg-[#d0122d] text-white"
                  : "text-[#5d5148] hover:bg-[#faf6ef]"
              }`}
            >
              All Uses
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  useFilter === "all" ? "bg-white/20" : "bg-[#f4eee5]"
                }`}
              >
                {brandFilter === "all"
                  ? categoryProducts.length
                  : categoryProducts.filter(
                      (product) => productBrandValue(product) === brandFilter
                    ).length}
              </span>
            </button>
            {useOptions.map(({ value, label }) => {
              const selected = useFilter === value;
              const count = categoryProducts.filter(
                (product) =>
                  productMatchesUse(product, value) &&
                  (brandFilter === "all" ||
                    productBrandValue(product) === brandFilter)
              ).length;

              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    updateProductFilters(categoryFilter, brandFilter, value)
                  }
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    selected
                      ? "bg-[#d0122d] text-white"
                      : "text-[#5d5148] hover:bg-[#faf6ef]"
                  }`}
                >
                  {label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      selected ? "bg-white/20" : "bg-[#f4eee5]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {deleteTarget ? (
        <div
          role="alertdialog"
          aria-labelledby="delete-product-title"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p id="delete-product-title" className="text-sm text-red-900">
            Delete &quot;{deleteTarget.name}&quot; permanently? Its gallery and
            variants will also be removed.
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void deleteProduct()}
            >
              {deleting ? "Deleting…" : "Delete product"}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#eadfce] bg-white">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="bg-[#faf6ef] text-[#9b1020]">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Brand</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleProducts.map((product) => (
              <tr key={product.id} className="border-t border-[#eadfce]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <AdminThumb src={product.image_src} alt={product.name} />
                    <div>
                      <p className="font-medium text-[#2b2118]">{product.name}</p>
                      <p className="text-xs text-zinc-500">{product.slug}</p>
                      {product.category === "flavour" ? (
                        <p className="mt-1 text-xs text-zinc-500">
                          Use: {flavourUseLabel(product.flavour_tab)}
                        </p>
                      ) : null}
                      {product.category === "espresso_machine" &&
                      product.groups ? (
                        <p className="mt-1 text-xs text-zinc-500">
                          {product.groups === 1
                            ? "Single group"
                            : `${product.groups} groups`}
                        </p>
                      ) : null}
                      {product.category === "espresso_machine" &&
                      product.uses?.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {espressoMachineUseCases
                            .filter(({ value }) => productHasUse(product, value))
                            .map(({ value, label }) => (
                              <span
                                key={value}
                                className="rounded-full bg-[#f4eee5] px-2 py-0.5 text-[10px] text-[#5d5148]"
                              >
                                {label}
                              </span>
                            ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {productBrandLabel(product)}
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {categoryLabel(product.category)}
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {product.sale_price !== null
                    ? currency.format(product.sale_price)
                    : product.price !== null
                      ? currency.format(product.price)
                      : "—"}
                </td>
                <td className="px-4 py-3 text-zinc-600">{product.stock ?? 0}</td>
                <td className="px-4 py-3 text-zinc-600">
                  {product.status === "draft" ? "Draft" : "Published"}
                </td>
                <td className="px-4 py-3">
                  {product.category === "espresso_machine" ||
                  product.category === "grinder" ? (
                    <Link
                      href={`/admin/products/details/${encodeURIComponent(product.slug)}`}
                      className="mr-3 text-[#5d5148] hover:underline"
                    >
                      View details
                    </Link>
                  ) : null}
                  <Link
                    href={`/admin/products/${product.id}/edit`}
                    className="mr-3 text-[#d0122d] hover:underline"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="text-red-700 hover:underline disabled:opacity-50"
                    disabled={deleting}
                    onClick={() => setDeleteTarget(product)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!loading && visibleProducts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-400">
                  {brandFilter !== "all"
                    ? `No products found for ${brandFilter}${
                        useFilter !== "all"
                          ? ` in ${productUseLabel(useFilter)}`
                          : ""
                      }.`
                    : useFilter !== "all"
                    ? `No ${categoryLabel(categoryFilter).toLowerCase()} found for ${productUseLabel(useFilter)}.`
                    : categoryFilter === "all"
                    ? "No products yet. Add a product to get started."
                    : `No ${categoryLabel(categoryFilter).toLowerCase()} yet.`}
                </td>
              </tr>
            ) : null}
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                  Loading products…
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
