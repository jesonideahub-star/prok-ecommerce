"use client";

import { useEffect, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, RotateCcw } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type CoffeeProductDetails = {
  id: string;
  name: string;
  description: string | null;
  image_src: string | null;
  coffee_category: string | null;
  brews: string[] | null;
  brands: { name: string } | { name: string }[] | null;
};

function coffeeBrandName(product: CoffeeProductDetails) {
  const brands = Array.isArray(product.brands) ? product.brands : [product.brands];
  return brands.find((brand) => brand?.name.trim())?.name.trim() ?? "Marcafé";
}

export function CoffeeProductDetailsPage({ slug }: { slug: string }) {
  const [product, setProduct] = useState<CoffeeProductDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        setIsLoading(true);
        setLoadError(false);
        const { data, error } = await createClient()
          .from("products")
          .select("id, name, description, image_src, coffee_category, brews, brands(name)")
          .eq("slug", slug)
          .eq("category", "coffee")
          .maybeSingle();

        if (error) throw error;
        if (active) setProduct(data as CoffeeProductDetails | null);
      } catch (error) {
        console.error("Unable to load the selected Marcafé coffee product.", error);
        if (active) setLoadError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadProduct();
    return () => {
      active = false;
    };
  }, [reloadKey, slug]);

  return (
    <main className="flex-1 bg-[#fff6f7] px-4 py-8 text-[#2b2118] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-[1120px]">
        <Link
          href="/coffee"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#8f4b39] transition-colors hover:text-[#d0122d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d0122d]"
        >
          <ArrowLeft className="size-4" />
          Back to Marcafé coffee
        </Link>

        {isLoading ? (
          <div className="mt-6 flex min-h-[280px] items-center justify-center gap-2 rounded-2xl border border-[#eadfce] bg-white/70 text-sm text-zinc-500">
            <LoaderCircle className="size-4 animate-spin" />
            Loading product details…
          </div>
        ) : loadError ? (
          <div className="mt-6 flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#eadfce] bg-white/70 text-center">
            <p role="alert" className="text-sm text-zinc-600">
              This coffee product could not be loaded.
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex items-center gap-2 rounded-full bg-[#d0122d] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ad1025]"
            >
              <RotateCcw className="size-3.5" />
              Try again
            </button>
          </div>
        ) : !product ? (
          <div className="mt-6 flex min-h-[280px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#eadfce] bg-white/70 text-center">
            <p role="status" className="text-sm text-zinc-600">
              Product not found.
            </p>
          </div>
        ) : (
          <article className="mt-6 grid overflow-hidden rounded-3xl border border-[#eadfce] bg-white shadow-sm md:grid-cols-2">
            <div className="relative min-h-[300px] bg-[#faf6ef] sm:min-h-[420px]">
              <Image
                src={product.image_src || "/images/marcafe-roasted-beans.png"}
                alt={product.name}
                fill
                priority
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-contain p-8 sm:p-12"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#d0122d] uppercase">
                {coffeeBrandName(product)}
              </p>
              <h1 className="mt-3 font-serif text-3xl font-bold text-[#2b2118] sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-2 text-sm font-medium text-[#8f4b39]">
                {product.coffee_category === "pods" ? "Coffee pods" : "Roasted coffee beans"}
              </p>
              {product.description ? (
                <p className="mt-5 whitespace-pre-line text-sm leading-7 text-zinc-600">
                  {product.description}
                </p>
              ) : null}
              {product.brews?.length ? (
                <div className="mt-6">
                  <h2 className="text-xs font-semibold tracking-wide text-zinc-700 uppercase">
                    Suitable for
                  </h2>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {product.brews.map((brew) => (
                      <li
                        key={brew}
                        className="rounded-full border border-[#eadfce] bg-[#fff9f4] px-3 py-1 text-xs text-zinc-600"
                      >
                        {brew.replaceAll("-", " ")}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <Link
                href="/contact"
                className="mt-8 inline-flex w-fit items-center justify-center rounded-full bg-[#d0122d] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ad1025] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d0122d]"
              >
                Enquire about this coffee
              </Link>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
