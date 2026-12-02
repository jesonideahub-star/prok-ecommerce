import Image from "@/components/media-image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type CatalogProduct = {
  name: string;
  brand: string | null;
  category: string;
  description: string | null;
  image_src: string | null;
};

export function CatalogProductDetailsPage({
  product,
}: {
  product: CatalogProduct;
}) {
  const categoryLabel = product.category
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());

  return (
    <main className="flex-1 bg-[#fff7f5] px-4 py-8 text-[#30231e] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-[1120px]">
        <Link
          href="/brands"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#8f4b39] transition-colors hover:text-[#d0122d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d0122d]"
        >
          <ArrowLeft className="size-4" />
          Back to brands
        </Link>

        <article className="mt-6 grid overflow-hidden rounded-3xl border border-[#eadfce] bg-white shadow-sm md:grid-cols-2">
          <div className="relative min-h-[300px] bg-[#faf6ef] sm:min-h-[420px]">
            {product.image_src ? (
              <Image
                src={product.image_src}
                alt={product.name}
                fill
                priority
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-contain p-8 sm:p-12"
              />
            ) : (
              <div className="flex h-full min-h-[300px] items-center justify-center text-sm text-zinc-500">
                Product image unavailable
              </div>
            )}
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#d0122d] uppercase">
              {product.brand ?? "Prokrate International"}
            </p>
            <h1 className="mt-3 font-serif text-3xl font-bold text-[#30231e] sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm font-medium text-[#8f4b39]">
              {categoryLabel}
            </p>
            {product.description ? (
              <p className="mt-5 whitespace-pre-line text-sm leading-7 text-zinc-600">
                {product.description}
              </p>
            ) : (
              <p className="mt-5 text-sm leading-7 text-zinc-600">
                Contact our team for more information about this product.
              </p>
            )}
            <Link
              href="/contact"
              className="mt-8 inline-flex w-fit items-center justify-center rounded-full bg-[#d0122d] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ad1025] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d0122d]"
            >
              Enquire about this product
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
