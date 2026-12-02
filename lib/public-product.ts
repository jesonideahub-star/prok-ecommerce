import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export const getPublicProduct = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("name, slug, category, description, image_src, status, brand_id")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;

  let brand: string | null = null;
  if (data?.brand_id) {
    const { data: brandData, error: brandError } = await supabase
      .from("brands")
      .select("name")
      .eq("id", data.brand_id)
      .maybeSingle();

    if (brandError) throw brandError;
    brand = brandData?.name ?? null;
  }

  return data ? { ...data, brand } : null;
});
