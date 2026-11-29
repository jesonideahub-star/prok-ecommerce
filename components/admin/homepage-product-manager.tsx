"use client";

import { useEffect, useState } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { createClient } from "@/lib/supabase/client";

type ManagerMode = "packages" | "top-sellers";
type Product = {
  id: string;
  name: string;
  category: string;
  image_src: string | null;
  is_top_seller: boolean;
  status: string;
};
type PackageDeal = {
  id: string;
  title: string;
  product_id: string | null;
  sort_order: number;
};

const categoryLabels: Record<string, string> = {
  espresso_machine: "Espresso Machine",
  grinder: "Grinder",
  coffee: "Coffee",
  flavour: "Flavour",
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

export function HomepageProductManager({ mode }: { mode: ManagerMode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [packages, setPackages] = useState<PackageDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingItem, setSavingItem] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadManagerData() {
      setLoading(true);
      setError("");

      try {
        const supabase = createClient();
        if (mode === "packages") {
          const [productsResult, packagesResult] = await Promise.all([
            supabase
              .from("products")
              .select("id, name, category, image_src, is_top_seller, status")
              .order("name"),
            supabase
              .from("package_deals")
              .select("id, title, product_id, sort_order")
              .order("sort_order"),
          ]);

          if (productsResult.error) throw productsResult.error;
          if (packagesResult.error) throw packagesResult.error;
          if (active) {
            setProducts((productsResult.data ?? []) as Product[]);
            setPackages((packagesResult.data ?? []) as PackageDeal[]);
          }
        } else {
          const { data, error: loadError } = await supabase
            .from("products")
            .select("id, name, category, image_src, is_top_seller, status")
            .eq("status", "published")
            .in("category", ["espresso_machine", "grinder"])
            .not("image_src", "is", null)
            .order("name");

          if (loadError) throw loadError;
          if (active) setProducts((data ?? []) as Product[]);
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, "Unable to load homepage products."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadManagerData();
    return () => {
      active = false;
    };
  }, [mode]);

  async function assignPackageProduct(packageDeal: PackageDeal, productId: string) {
    if (savingItem) return;
    setSavingItem(packageDeal.id);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("package_deals")
        .update({ product_id: productId || null })
        .eq("id", packageDeal.id)
        .select("id, product_id")
        .single();

      if (saveError) throw saveError;
      setPackages((current) =>
        current.map((item) =>
          item.id === data.id ? { ...item, product_id: data.product_id } : item
        )
      );
      setNotice("Homepage package product saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save the homepage package product."));
    } finally {
      setSavingItem("");
    }
  }

  async function setTopSeller(product: Product, selected: boolean) {
    if (savingItem) return;
    setSavingItem(product.id);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("products")
        .update({ is_top_seller: selected })
        .eq("id", product.id)
        .select("id")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("The product selection was not saved.");

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_top_seller: selected } : item
        )
      );
      setNotice(`${product.name} ${selected ? "added to" : "removed from"} Top Sellers.`);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to update the Top Sellers selection."));
    } finally {
      setSavingItem("");
    }
  }

  const isPackages = mode === "packages";
  const title = isPackages ? "Homepage Packages" : "Homepage Top Sellers";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">{title}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isPackages
            ? "Choose published products to show in the homepage package carousel."
            : "Select published espresso machines and grinders for the homepage Top Sellers section."}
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
          Loading products…
        </p>
      ) : error ? null : isPackages ? (
        packages.length ? (
          <div className="space-y-3">
            {packages.map((packageDeal) => {
              const selectedProduct = products.find(
                (product) => product.id === packageDeal.product_id
              );
              const selectedProductIsAvailable = Boolean(
                selectedProduct?.status === "published" && selectedProduct.image_src
              );
              const selectableProducts = products.filter(
                (product) => product.status === "published" && product.image_src
              );

              return (
                <section
                  key={packageDeal.id}
                  className="flex flex-wrap items-center gap-4 rounded-xl border border-[#eadfce] bg-white p-4"
                >
                  <AdminThumb
                    src={selectedProduct?.image_src}
                    alt={selectedProduct?.name ?? packageDeal.title}
                  />
                  <div className="min-w-[150px] flex-1">
                    <h2 className="font-semibold text-[#2b2118]">{packageDeal.title}</h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      {selectedProduct && selectedProductIsAvailable
                        ? `Showing ${selectedProduct.name} on the homepage.`
                        : selectedProduct
                          ? `${selectedProduct.name} is not displayed because it is ${selectedProduct.status !== "published" ? "unpublished" : "missing an image"}.`
                          : "Choose a product to display instead of the old package image."}
                    </p>
                  </div>
                  <label className="w-full space-y-1.5 sm:w-80">
                    <span className="text-sm font-medium">Homepage product</span>
                    <select
                      aria-label={`Homepage product for ${packageDeal.title}`}
                      className="h-10 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm"
                      value={packageDeal.product_id ?? ""}
                      disabled={Boolean(savingItem)}
                      onChange={(event) =>
                        void assignPackageProduct(packageDeal, event.currentTarget.value)
                      }
                    >
                      <option value="">Hide this package image</option>
                      {packageDeal.product_id && !selectedProductIsAvailable ? (
                        <option value={packageDeal.product_id} disabled>
                          {selectedProduct
                            ? `${selectedProduct.name} — not available for display`
                            : "Previously selected product — unavailable"}
                        </option>
                      ) : null}
                      {selectableProducts.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} — {categoryLabels[product.category] ?? product.category}
                        </option>
                      ))}
                    </select>
                  </label>
                  {savingItem === packageDeal.id ? (
                    <span role="status" className="w-full text-xs text-zinc-500 sm:text-right">
                      Saving…
                    </span>
                  ) : null}
                </section>
              );
            })}
          </div>
        ) : (
          <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
            No package entries are available to configure.
          </p>
        )
      ) : products.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {products.map((product) => (
            <label
              key={product.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#eadfce] bg-white p-4"
            >
              <input
                type="checkbox"
                checked={product.is_top_seller}
                disabled={Boolean(savingItem)}
                onChange={(event) =>
                  void setTopSeller(product, event.currentTarget.checked)
                }
              />
              <AdminThumb src={product.image_src} alt={product.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-[#2b2118]">
                  {product.name}
                </span>
                <span className="mt-1 block text-xs text-zinc-500">
                  {categoryLabels[product.category] ?? product.category}
                </span>
              </span>
              {savingItem === product.id ? (
                <span role="status" className="text-xs text-zinc-500">Saving…</span>
              ) : null}
            </label>
          ))}
        </div>
      ) : (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          No published products with images are available.
        </p>
      )}
    </div>
  );
}
