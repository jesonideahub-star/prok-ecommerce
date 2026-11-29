export const productCatalogsBucket = "product-catalogs";

export type ProductCatalogFile = {
  path: string;
  file_name: string;
};

export function readProductCatalogFiles(value: unknown): ProductCatalogFile[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const record = item as Record<string, unknown>;
    if (
      typeof record.path !== "string" ||
      typeof record.file_name !== "string" ||
      !record.path ||
      !record.file_name
    ) {
      return [];
    }
    return [{ path: record.path, file_name: record.file_name }];
  });
}
