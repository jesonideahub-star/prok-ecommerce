import { ProductsPage } from "@/components/admin/products-page";

export default async function AdminProductsPage({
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
      initialCategory={
        typeof filters.category === "string" ? filters.category : undefined
      }
      initialBrand={typeof filters.brand === "string" ? filters.brand : undefined}
      initialUse={typeof filters.use === "string" ? filters.use : undefined}
    />
  );
}
