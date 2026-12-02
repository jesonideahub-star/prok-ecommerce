import { createClient } from "@/lib/supabase/client";

export type ProductRatingSummary = {
  rating: number;
  count: number;
};

export function productRatingNameKey(name: string) {
  return name.trim().toLocaleLowerCase();
}

export async function loadProductRatingSummaries(
  productNames: readonly string[]
): Promise<Map<string, ProductRatingSummary>> {
  const names = [...new Set(productNames.map((name) => name.trim()).filter(Boolean))];
  if (!names.length) return new Map();

  const { data, error } = await createClient()
    .from("products")
    .select("name, review_rating, review_count")
    .in("name", names);

  if (error) throw error;

  return new Map(
    ((data ?? []) as {
      name: string;
      review_rating: number | string | null;
      review_count: number | null;
    }[]).map((product) => {
      const rating = Number(product.review_rating);
      const count = Number(product.review_count);
      return [
        productRatingNameKey(product.name),
        {
          rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0,
          count: Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0,
        },
      ];
    })
  );
}
