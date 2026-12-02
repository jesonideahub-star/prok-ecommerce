import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CoffeeProductDetailsPage } from "@/components/coffee/coffee-product-details-page";
import { CatalogProductDetailsPage } from "@/components/products/catalog-product-details-page";
import { GrinderProductPage } from "@/components/grinders/grinder-product-page";
import { EspressoMachineProductPage } from "@/components/espresso-machines/espresso-machine-product-page";
import { siteContact } from "@/lib/site";
import { mediaUrl } from "@/lib/supabase/media";
import { getPublicProduct } from "@/lib/public-product";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProduct(slug);

  if (!product || product.status !== "published") {
    return {
      title: "Coffee Equipment & Products | Prokrate International",
      description:
        "Explore coffee machines, grinders, coffee, and beverage products from Prokrate International in the Philippines.",
      robots: { index: false, follow: true },
    };
  }

  const title = [
    product.name,
    product.brand && product.brand !== product.name ? product.brand : null,
    "Prokrate Philippines",
  ]
    .filter(Boolean)
    .join(" | ");
  const description =
    product.description?.replace(/\s+/g, " ").trim().slice(0, 160) ||
    `${product.name}${product.brand ? ` by ${product.brand}` : ""} from Prokrate International. View product details and contact us for availability in the Philippines.`;
  const productImage = product.image_src
    ? new URL(mediaUrl(product.image_src), siteContact.website).toString()
    : null;

  return {
    title,
    description,
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      type: "website",
      siteName: siteContact.legalName,
      title,
      description,
      url: `/products/${slug}`,
      ...(productImage
        ? { images: [{ url: productImage, alt: product.name }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(productImage ? { images: [productImage] } : {}),
    },
  };
}

export default async function Page({
  params,
}: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getPublicProduct(slug);

  const isLegacyNettunoProduct = slug === "nettuno-a1";
  if (
    !isLegacyNettunoProduct &&
    (!product || product.status !== "published")
  ) {
    notFound();
  }

  if (
    product?.category === "espresso_machine" ||
    isLegacyNettunoProduct
  ) {
    return <EspressoMachineProductPage slug={slug} />;
  }

  if (!product) notFound();

  if (product.category === "coffee") {
    return <CoffeeProductDetailsPage slug={slug} />;
  }

  if (product.category === "grinder") {
    return <GrinderProductPage slug={slug} />;
  }

  return <CatalogProductDetailsPage product={product} />;
}