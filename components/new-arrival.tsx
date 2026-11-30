"use client";

import { useEffect, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { createClient } from "@/lib/supabase/client";

type ProductRow = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  image_src: string | null;
  price: number | string | null;
  sale_price: number | string | null;
};

type NewArrivalProduct = Omit<ProductRow, "price" | "sale_price"> & {
  price: number | null;
  sale_price: number | null;
};

function toPrice(value: number | string | null) {
  if (value === null || value === "") return null;
  const price = Number(value);
  return Number.isFinite(price) ? price : null;
}

function formatPrice(value: number) {
  return `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatCategory(category: string) {
  return category
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getCategoryHref(category: string, name: string) {
  const categoryRoutes: Record<string, string> = {
    espresso_machine: "/espresso-machines",
    grinder: "/grinders",
    coffee: "/coffee",
    flavour: "/flavours",
  };

  return categoryRoutes[category] ?? `/search?q=${encodeURIComponent(name)}`;
}

export function NewArrival({
  title,
  description,
}: {
  title?: string | null;
  description?: string | null;
}) {
  const [products, setProducts] = useState<NewArrivalProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [carouselApi, setCarouselApi] = useState<CarouselApi | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!carouselApi || products.length < 2 || prefersReducedMotion) return;
    const timer = window.setInterval(() => carouselApi.scrollNext(), 6000);
    return () => window.clearInterval(timer);
  }, [carouselApi, prefersReducedMotion, products.length]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const { data, error: queryError } = await createClient()
          .from("products")
          .select("id, name, category, description, image_src, price, sale_price")
          .eq("status", "published")
          .eq("is_new", true)
          .not("image_src", "is", null)
          .order("created_at", { ascending: false })
          .limit(12);

        if (queryError) throw queryError;
        if (!active) return;

        setProducts(
          ((data ?? []) as ProductRow[])
            .filter((product) => product.image_src?.trim())
            .map((product) => ({
              ...product,
              price: toPrice(product.price),
              sale_price: toPrice(product.sale_price),
            }))
        );
      } catch (loadError) {
        console.error("Unable to load homepage new arrivals.", loadError);
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const heading = title?.trim() || "New Arrival Products";
  const subheading =
    description?.trim() || "Explore our latest coffee products and equipment.";

  if (!loading && !error && products.length === 0) return null;

  return (
    <section className="bg-[#FBF5EE] px-4 py-10 sm:px-6 md:py-14 lg:px-8">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex items-center justify-center gap-3 text-center sm:gap-5">
          <span className="hidden h-px flex-1 bg-[#f3d9dc] sm:block" />
          <div>
            <h2 className="font-serif text-2xl text-[#d0122d] md:text-3xl">
              {heading}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">{subheading}</p>
          </div>
          <span className="hidden h-px flex-1 bg-[#f3d9dc] sm:block" />
        </div>

        {loading ? (
          <p role="status" className="mt-8 text-center text-sm text-zinc-500">
            Loading new arrivals…
          </p>
        ) : error ? (
          <p role="alert" className="mt-8 text-center text-sm text-zinc-500">
            New arrivals are temporarily unavailable.
          </p>
        ) : (
          <Carousel
            setApi={setCarouselApi}
            opts={{
              align: "start",
              loop: products.length > 1,
              slidesToScroll: 1,
              duration: 60,
            }}
            className="mt-7"
          >
            <div className="mb-3 flex justify-end gap-2">
              <button
                type="button"
                aria-label="Previous new arrivals"
                onClick={() => carouselApi?.scrollPrev()}
                disabled={!carouselApi?.canScrollPrev()}
                className="inline-flex size-9 items-center justify-center rounded-full border border-[#eadfce] bg-white text-[#9b1020] transition hover:bg-[#fff1f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next new arrivals"
                onClick={() => carouselApi?.scrollNext()}
                disabled={!carouselApi?.canScrollNext()}
                className="inline-flex size-9 items-center justify-center rounded-full border border-[#eadfce] bg-white text-[#9b1020] transition hover:bg-[#fff1f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
            <CarouselContent className="pb-2">
              {products.map((product) => {
                const currentPrice = product.sale_price ?? product.price;
                const hasSale =
                  product.sale_price !== null &&
                  product.price !== null &&
                  product.sale_price < product.price;
                const productHref = getCategoryHref(product.category, product.name);

                return (
                  <CarouselItem
                    key={product.id}
                    className="basis-[82%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5"
                  >
                    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#f0dfe0] bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                      <Link
                        href={productHref}
                        className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-[#faf7f3]"
                      >
                        <Image
                          src={product.image_src ?? ""}
                          alt={product.name}
                          fill
                          className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
                          sizes="(min-width: 1280px) 220px, (min-width: 768px) 30vw, 80vw"
                        />
                        <span className="absolute left-2 top-2 rounded-full bg-[#d0122d] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase">
                          New
                        </span>
                      </Link>
                      <div className="flex flex-1 flex-col px-1 pt-3">
                        <p className="text-[10px] font-medium tracking-wide text-[#9b1020] uppercase">
                          {formatCategory(product.category)}
                        </p>
                        <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-[#2b2118]">
                          {product.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-4 text-zinc-500">
                          {product.description?.trim() || formatCategory(product.category)}
                        </p>
                        <div className="mt-3 flex min-h-6 items-baseline gap-2">
                          {currentPrice !== null ? (
                            <>
                              <span className="text-sm font-bold text-[#a32020]">
                                {formatPrice(currentPrice)}
                              </span>
                              {hasSale && product.price !== null ? (
                                <span className="text-xs text-zinc-400 line-through">
                                  {formatPrice(product.price)}
                                </span>
                              ) : null}
                            </>
                          ) : (
                            <span className="text-xs text-zinc-500">
                              Price on request
                            </span>
                          )}
                        </div>
                        <Link
                          href={productHref}
                          className="mt-3 inline-flex h-9 items-center justify-center rounded-full bg-[#A20D21] px-4 text-xs font-semibold text-white transition hover:bg-[#80091B]"
                        >
                          Shop {formatCategory(product.category)}
                        </Link>
                      </div>
                    </article>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
          </Carousel>
        )}
      </div>
    </section>
  );
}
