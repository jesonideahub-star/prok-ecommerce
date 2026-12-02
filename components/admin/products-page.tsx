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
  brand_id: string | null;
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

type BrandOption = {
  id: string;
  name: string;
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
  if (/^eureka(?:\s+1920)?$/.test(normalizedName)) {
    return "Eureka 1920";
  }
  if (normalizedName === "puly caff" || normalizedName === "pulycaff") {
    return pulyCaffBrand;
  }
  if (normalizedName === "dediese" || normalizedName === "didiese") {
    return "Didiesse";
  }
  if (normalizedName === "doge") return "Doge";
  return name.trim();
}

function uniqueBrandOptions(brands: BrandOption[]) {
  const options = new Map<
    string,
    { brand: BrandOption; hasCanonicalName: boolean }
  >();

  for (const brand of brands) {
    const name = canonicalBrandName(brand.name);
    const key = name.toLowerCase();
    const hasCanonicalName = brand.name.trim().toLowerCase() === key;
    const current = options.get(key);

    if (!current || (hasCanonicalName && !current.hasCanonicalName)) {
      options.set(key, {
        brand: { id: brand.id, name },
        hasCanonicalName,
      });
    }
  }

  return [...options.values()]
    .map(({ brand }) => brand)
    .sort((left, right) => left.name.localeCompare(right.name));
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
  const [brandRecords, setBrandRecords] = useState<BrandOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [brandAssignmentProductId, setBrandAssignmentProductId] = useState<
    string | null
  >(null);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [savingBrandId, setSavingBrandId] = useState<string | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [bulkBrandId, setBulkBrandId] = useState("");
  const [assigningBulkBrand, setAssigningBulkBrand] = useState(false);
  const [notice, setNotice] = useState("");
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
  const visibleUnassignedProducts = visibleProducts.filter(
    (product) => !product.brand_id,
  );
  const selectedVisibleUnassignedProducts = visibleUnassignedProducts.filter(
    (product) => selectedProductIds.has(product.id),
  );
  const allVisibleUnassignedSelected =
    visibleUnassignedProducts.length > 0 &&
    visibleUnassignedProducts.every((product) =>
      selectedProductIds.has(product.id),
    );

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const supabase = createClient();
        const [productsResult, brandsResult] = await Promise.all([
          supabase
            .from("products")
            .select("id, name, slug, brand_id, category, flavour_tab, groups, uses, price, sale_price, stock, status, image_src, brands(name)")
            .order("name", { ascending: true }),
          supabase.from("brands").select("id, name").order("name"),
        ]);

        if (productsResult.error) throw productsResult.error;
        if (brandsResult.error) throw brandsResult.error;
        if (active) {
          setProducts((productsResult.data ?? []) as Product[]);
          setBrandRecords(uniqueBrandOptions(brandsResult.data ?? []));
        }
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
    setSelectedProductIds(new Set());
    setBulkBrandId("");
    setNotice("");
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

  function toggleProductSelection(productId: string) {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }

  function toggleAllVisibleUnassignedProducts() {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (allVisibleUnassignedSelected) {
        visibleUnassignedProducts.forEach((product) => next.delete(product.id));
      } else {
        visibleUnassignedProducts.forEach((product) => next.add(product.id));
      }
      return next;
    });
  }

  async function assignBrand(product: Product) {
    if (!selectedBrandId || savingBrandId) return;
    const selectedBrand = brandRecords.find(
      (brand) => brand.id === selectedBrandId
    );
    if (!selectedBrand) {
      setError("Choose a brand before inserting it.");
      return;
    }

    setSavingBrandId(product.id);
    setError("");
    try {
      const { error: updateError } = await createClient()
        .from("products")
        .update({ brand_id: selectedBrand.id })
        .eq("id", product.id);

      if (updateError) throw updateError;

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? {
                ...item,
                brand_id: selectedBrand.id,
                brands: { name: selectedBrand.name },
              }
            : item
        )
      );
      setSelectedProductIds((current) => {
        const next = new Set(current);
        next.delete(product.id);
        return next;
      });
      setBrandAssignmentProductId(null);
      setSelectedBrandId("");
    } catch (assignError) {
      setError(
        assignError instanceof Error
          ? assignError.message
          : `Unable to assign a brand to ${product.name}.`
      );
    } finally {
      setSavingBrandId(null);
    }
  }

  async function assignBrandToSelectedProducts() {
    if (!bulkBrandId || assigningBulkBrand) return;
    const selectedBrand = brandRecords.find(
      (brand) => brand.id === bulkBrandId,
    );
    if (!selectedBrand) {
      setError("Choose a brand before inserting it.");
      return;
    }

    const productIds = selectedVisibleUnassignedProducts.map(
      (product) => product.id,
    );
    if (!productIds.length) return;

    setAssigningBulkBrand(true);
    setError("");
    setNotice("");
    try {
      const { data, error: updateError } = await createClient()
        .from("products")
        .update({ brand_id: selectedBrand.id })
        .in("id", productIds)
        .is("brand_id", null)
        .select("id");

      if (updateError) throw updateError;

      const updatedIds = new Set((data ?? []).map((product) => product.id));
      if (updatedIds.size === 0) {
        throw new Error(
          "No selected products were updated. Reload the product list and try again.",
        );
      }

      setProducts((current) =>
        current.map((product) =>
          updatedIds.has(product.id)
            ? {
                ...product,
                brand_id: selectedBrand.id,
                brands: { name: selectedBrand.name },
              }
            : product,
        ),
      );
      setSelectedProductIds((current) => {
        const next = new Set(current);
        productIds.forEach((productId) => next.delete(productId));
        return next;
      });
      setBulkBrandId("");
      setNotice(
        updatedIds.size === productIds.length
          ? `Added ${selectedBrand.name} to ${updatedIds.size} products.`
          : `Added ${selectedBrand.name} to ${updatedIds.size} products. Some selected products were already assigned a brand and were skipped.`,
      );
    } catch (assignError) {
      setError(
        assignError instanceof Error
          ? assignError.message
          : "Unable to assign the selected brand to these products.",
      );
    } finally {
      setAssigningBulkBrand(false);
    }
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
      setSelectedProductIds((current) => {
        const next = new Set(current);
        next.delete(deleteTarget.id);
        return next;
      });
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
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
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

      {visibleUnassignedProducts.length > 0 ? (
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eadfce] bg-white p-3">
          <button
            type="button"
            className="text-sm font-medium text-[#9b1020] hover:underline"
            disabled={assigningBulkBrand}
            onClick={toggleAllVisibleUnassignedProducts}
          >
            {allVisibleUnassignedSelected
              ? "Clear visible selection"
              : `Select all ${visibleUnassignedProducts.length} unassigned`}
          </button>
          <span className="text-sm text-zinc-500">
            {selectedVisibleUnassignedProducts.length} selected
          </span>
          {selectedVisibleUnassignedProducts.length > 0 &&
          brandRecords.length > 0 ? (
            <>
              <select
                aria-label="Choose brand for selected products"
                className="h-9 rounded-md border border-[#eadfce] bg-white px-3 text-sm text-[#2b2118]"
                disabled={assigningBulkBrand}
                onChange={(event) => setBulkBrandId(event.target.value)}
                value={bulkBrandId}
              >
                <option value="">Select brand</option>
                {brandRecords.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
              <Button
                disabled={!bulkBrandId || assigningBulkBrand}
                onClick={() => void assignBrandToSelectedProducts()}
                type="button"
              >
                {assigningBulkBrand ? "Inserting..." : "Insert brand"}
              </Button>
              <button
                type="button"
                className="text-sm text-zinc-500 hover:underline"
                disabled={assigningBulkBrand}
                onClick={() => {
                  setSelectedProductIds(new Set());
                  setBulkBrandId("");
                }}
              >
                Clear
              </button>
            </>
          ) : null}
          {selectedVisibleUnassignedProducts.length > 0 &&
          brandRecords.length === 0 ? (
            <span className="text-sm text-zinc-500">
              No brands are available.{" "}
              <Link className="text-[#d0122d] hover:underline" href="/admin/brands">
                Add a brand
              </Link>
            </span>
          ) : null}
        </section>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#eadfce] bg-white">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="bg-[#faf6ef] text-[#9b1020]">
            <tr>
              <th className="px-3 py-3 font-medium">
                <input
                  type="checkbox"
                  aria-label="Select all unassigned visible products"
                  checked={allVisibleUnassignedSelected}
                  disabled={visibleUnassignedProducts.length === 0}
                  onChange={toggleAllVisibleUnassignedProducts}
                  className="size-4 accent-[#d0122d]"
                />
              </th>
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
                <td className="px-3 py-3">
                  {!product.brand_id ? (
                    <input
                      type="checkbox"
                      aria-label={`Select ${product.name} for brand assignment`}
                      checked={selectedProductIds.has(product.id)}
                      disabled={assigningBulkBrand || savingBrandId !== null}
                      onChange={() => toggleProductSelection(product.id)}
                      className="size-4 accent-[#d0122d]"
                    />
                  ) : null}
                </td>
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
                  {!product.brand_id ? (
                    brandAssignmentProductId === product.id ? (
                      <span className="mr-3 inline-flex flex-wrap items-center gap-2">
                        {brandRecords.length > 0 ? (
                          <>
                            <select
                              aria-label={`Select brand for ${product.name}`}
                              className="h-8 rounded-md border border-[#eadfce] bg-white px-2 text-xs text-[#2b2118]"
                              disabled={savingBrandId !== null}
                              onChange={(event) =>
                                setSelectedBrandId(event.target.value)
                              }
                              value={selectedBrandId}
                            >
                              <option value="">Select brand</option>
                              {brandRecords.map((brand) => (
                                <option key={brand.id} value={brand.id}>
                                  {brand.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="text-[#d0122d] hover:underline disabled:opacity-50"
                              disabled={
                                !selectedBrandId || savingBrandId !== null
                              }
                              onClick={() => void assignBrand(product)}
                            >
                              {savingBrandId === product.id
                                ? "Inserting…"
                                : "Insert"}
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-zinc-500">
                            No brands available.{" "}
                            <Link
                              className="text-[#d0122d] hover:underline"
                              href="/admin/brands"
                            >
                              Add a brand
                            </Link>
                          </span>
                        )}
                        <button
                          type="button"
                          className="text-zinc-500 hover:underline"
                          disabled={savingBrandId !== null}
                          onClick={() => {
                            setBrandAssignmentProductId(null);
                            setSelectedBrandId("");
                          }}
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="mr-3 text-[#d0122d] hover:underline"
                        onClick={() => {
                          setError("");
                          setBrandAssignmentProductId(product.id);
                          setSelectedBrandId("");
                        }}
                      >
                        Add brand
                      </button>
                    )
                  ) : null}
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
                <td colSpan={8} className="px-4 py-8 text-center text-zinc-400">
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
                <td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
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
