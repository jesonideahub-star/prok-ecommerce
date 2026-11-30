import { notFound } from "next/navigation";

import { EspressoMachineProductPage } from "@/components/espresso-machines/espresso-machine-product-page";
import { GrinderProductPage } from "@/components/grinders/grinder-product-page";
import { createClient } from "@/lib/supabase/server";

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product, error } = await supabase
    .from("products")
    .select("category")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  if (!product) notFound();

  if (product.category === "espresso_machine") {
    return <EspressoMachineProductPage slug={slug} />;
  }

  if (product.category === "grinder") {
    return <GrinderProductPage slug={slug} />;
  }

  notFound();
}
