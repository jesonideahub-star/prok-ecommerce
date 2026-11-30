import type { Metadata } from "next";

import { CoffeeProductDetailsPage } from "@/components/coffee/coffee-product-details-page";
import { GrinderProductPage } from "@/components/grinders/grinder-product-page";
import { EspressoMachineProductPage } from "@/components/espresso-machines/espresso-machine-product-page";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Product Details | Prokrate International",
  description:
    "Explore product specifications and details from Prokrate International.",
};

export default async function Page({
  params,
}: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product, error } = await supabase
    .from("products")
    .select("category")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;

  if (product?.category === "espresso_machine" || slug === "nettuno-a1") {
    return <EspressoMachineProductPage slug={slug} />;
  }

  if (product?.category === "coffee") {
    return <CoffeeProductDetailsPage slug={slug} />;
  }

  return <GrinderProductPage slug={slug} />;
}