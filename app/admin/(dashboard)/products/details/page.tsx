import { ProductsPage } from "@/components/admin/products-page";

export default async function AdminProductDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string | string[];
    brand?: string | string[];
    use?: string | string[];
  }>;
}) {
  const filters = await searchParams;

  return (
    <ProductsPage
      basePath="/admin/products/details"
      pageTitle="Product Details"
      pageDescription="Browse products by category, brand, and espresso machine use. Open View details to preview machine and grinder pages."
      initialCategory={
        typeof filters.category === "string" ? filters.category : undefined
      }
      initialBrand={typeof filters.brand === "string" ? filters.brand : undefined}
      initialUse={typeof filters.use === "string" ? filters.use : undefined}
    />
  );
}
