"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { ProductRatingStars } from "@/components/product-rating-stars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type ProductRatingRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  review_rating: number;
  review_count: number;
};

const categories = [
  { value: "all", label: "All categories" },
  { value: "espresso_machine", label: "Espresso Machines" },
  { value: "grinder", label: "Grinders" },
  { value: "coffee", label: "Coffee" },
  { value: "flavour", label: "Flavours" },
];

function getErrorMessage(error: unknown, fallback: string) {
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
  return categories.find((item) => item.value === category)?.label ?? category;
}

export function ProductRatingsManager() {
  const [products, setProducts] = useState<ProductRatingRow[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("products")
      .select("id, name, slug, category, review_rating, review_count")
      .order("name", { ascending: true });

    if (loadError) throw loadError;

    return ((data ?? []) as ProductRatingRow[]).map((product) => ({
      ...product,
      review_rating: Number(product.review_rating) || 0,
      review_count: Number(product.review_count) || 0,
    }));
  }, []);

  useEffect(() => {
    let active = true;
    void loadProducts()
      .then((loadedProducts) => {
        if (active) setProducts(loadedProducts);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            getErrorMessage(
              loadError,
              "Unable to load product ratings. Apply the product ratings Supabase migration and try again."
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        categoryFilter === "all" || product.category === categoryFilter;
      const matchesSearch =
        !query ||
        product.name.toLocaleLowerCase().includes(query) ||
        product.slug.toLocaleLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, products, search]);

  function updateProduct(
    id: string,
    key: "review_rating" | "review_count",
    value: number
  ) {
    setProducts((current) =>
      current.map((product) =>
        product.id === id ? { ...product, [key]: value } : product
      )
    );
  }

  async function saveRating(
    product: ProductRatingRow,
    rating = product.review_rating,
    count = product.review_count
  ) {
    if (savingId) return;
    if (
      !Number.isFinite(rating) ||
      rating < 0 ||
      rating > 5 ||
      Math.round(rating * 2) / 2 !== rating
    ) {
      setError("Choose a rating from 0 to 5 in half-star steps.");
      return;
    }
    if (!Number.isInteger(count) || count < 0) {
      setError("Enter a whole-number rating count of 0 or more.");
      return;
    }
    if ((rating === 0) !== (count === 0)) {
      setError("Set both a star rating and a rating count, or clear both.");
      return;
    }

    setSavingId(product.id);
    setError("");
    setNotice("");
    try {
      const { data, error: saveError } = await createClient()
        .from("products")
        .update({ review_rating: rating, review_count: count })
        .eq("id", product.id)
        .select("id, review_rating, review_count")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("Supabase did not return the saved product rating.");

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? {
                ...item,
                review_rating: Number(data.review_rating),
                review_count: Number(data.review_count),
              }
            : item
        )
      );
      setNotice(`Rating for "${product.name}" saved.`);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save this product rating."));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#35151c]">Product Ratings</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#81666b]">
          Set the star rating and rating count shown for each product. This stores
          summary ratings only; it does not store reviewer names or comments.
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

      <section className="space-y-4 rounded-xl border border-[#ead4d8] bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="space-y-1">
            <Label htmlFor="product-rating-search">Search products</Label>
            <Input
              id="product-rating-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by product name"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="product-rating-category">Category</Label>
            <select
              id="product-rating-category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p role="status" className="rounded-lg bg-[#fffafb] p-4 text-sm text-zinc-500">
            Loading products…
          </p>
        ) : error ? null : products.length === 0 ? (
          <p className="rounded-lg bg-[#fffafb] p-4 text-sm text-zinc-500">
            No products found.
          </p>
        ) : filteredProducts.length === 0 ? (
          <p className="rounded-lg bg-[#fffafb] p-4 text-sm text-zinc-500">
            No products match those filters.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#f1e7e9]">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#fff7f8] text-[#654c51]">
                <tr>
                  <th scope="col" className="px-3 py-3 font-medium">Product</th>
                  <th scope="col" className="px-3 py-3 font-medium">Rating</th>
                  <th scope="col" className="px-3 py-3 font-medium">Rating count</th>
                  <th scope="col" className="px-3 py-3 font-medium">Preview</th>
                  <th scope="col" className="px-3 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e7e9]">
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td className="px-3 py-3">
                      <p className="font-medium text-[#35151c]">{product.name}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatCategory(product.category)}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        aria-label={`Rating for ${product.name}`}
                        value={product.review_rating}
                        onChange={(event) =>
                          updateProduct(
                            product.id,
                            "review_rating",
                            Number(event.target.value)
                          )
                        }
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value={0}>No rating</option>
                        {Array.from({ length: 10 }, (_, index) => {
                          const rating = (index + 1) / 2;
                          return (
                            <option key={rating} value={rating}>
                              {rating.toFixed(1)} stars
                            </option>
                          );
                        })}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <Input
                        aria-label={`Rating count for ${product.name}`}
                        type="number"
                        min={0}
                        step={1}
                        value={product.review_count}
                        onChange={(event) =>
                          updateProduct(
                            product.id,
                            "review_count",
                            Number(event.target.value)
                          )
                        }
                        className="w-28"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <ProductRatingStars
                        rating={product.review_rating}
                        count={product.review_count}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={Boolean(savingId)}
                          onClick={() => void saveRating(product)}
                        >
                          {savingId === product.id ? "Saving…" : "Save"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={
                            Boolean(savingId) ||
                            (product.review_rating === 0 && product.review_count === 0)
                          }
                          onClick={() => void saveRating(product, 0, 0)}
                        >
                          Clear
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
