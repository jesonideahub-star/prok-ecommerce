"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number | null;
  sale_price: number | null;
  stock: number;
  status: string;
  image_src: string | null;
};

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const { data, error: loadError } = await createClient()
          .from("products")
          .select("id, name, slug, category, price, sale_price, stock, status, image_src")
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
          <h1 className="font-serif text-3xl text-[#2b2118]">Products</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Add, edit, publish, and remove products from the catalog.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex h-9 items-center rounded-lg bg-[#d0122d] px-4 text-sm font-medium text-white transition hover:bg-[#a91020]"
        >
          Add product
        </Link>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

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
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[#faf6ef] text-[#9b1020]">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-t border-[#eadfce]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <AdminThumb src={product.image_src} alt={product.name} />
                    <div>
                      <p className="font-medium text-[#2b2118]">{product.name}</p>
                      <p className="text-xs text-zinc-500">{product.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {product.category.replaceAll("_", " ")}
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
            {!loading && products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">
                  No products yet. Add a product to get started.
                </td>
              </tr>
            ) : null}
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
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
