"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Coffee,
} from "lucide-react";

import { CatalogAd } from "@/components/ads/catalog-ad";
import { createClient } from "@/lib/supabase/client";
import {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";

type SortKey = "default" | "az" | "za";
type BrandProduct = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  brandSlug: string | null;
  category: string;
  image_src: string | null;
};
type BrandProductRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  image_src: string | null;
  brands:
    | { name: string; slug: string; status: string }
    | { name: string; slug: string; status: string }[]
    | null;
};
type BrandLogoRecord = {
  id: string;
  name: string;
  slug: string;
  logo_src: string | null;
  sort_order: number;
};
type BrandLogoImage = Omit<BrandLogoRecord, "logo_src"> & { logo_src: string };

export function BrandsPage({ brand }: { brand?: string }) {
  const [sort, setSort] = useState<SortKey>("default");
  const [brandCarousel, setBrandCarousel] = useState<CarouselApi>();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [brandBoardLogos, setBrandBoardLogos] = useState<BrandLogoImage[]>([]);
  const [isLoadingBrandLogos, setIsLoadingBrandLogos] = useState(true);
  const [brandLogoLoadError, setBrandLogoLoadError] = useState<string | null>(null);
  const [products, setProducts] = useState<BrandProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productLoadError, setProductLoadError] = useState<string | null>(null);
  const selectedBrand =
    brandBoardLogos.find((item) => item.slug === brand)?.name ??
    products.find((item) => item.brandSlug === brand)?.brand;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!brandCarousel || brandBoardLogos.length < 2 || prefersReducedMotion) return;
    const timer = window.setInterval(() => brandCarousel.scrollNext(), 5000);
    return () => window.clearInterval(timer);
  }, [brandBoardLogos.length, brandCarousel, prefersReducedMotion]);

  useEffect(() => {
    let active = true;

    async function loadBrandLogos() {
      setIsLoadingBrandLogos(true);
      setBrandLogoLoadError(null);
      try {
        const { data, error } = await createClient()
          .from("brands")
          .select("id, name, slug, logo_src, sort_order, status")
          .eq("status", "published")
          .not("logo_src", "is", null)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });

        if (error) throw error;
        if (!active) return;

        setBrandBoardLogos(
          ((data ?? []) as BrandLogoRecord[]).filter(
            (row): row is BrandLogoImage =>
              typeof row.logo_src === "string" && row.logo_src.trim() !== ""
          )
        );
      } catch (error) {
        console.error("Unable to load public brand logos from the brands table.", error);
        if (active) {
          setBrandLogoLoadError("Brand logos could not be loaded from the brands table.");
        }
      } finally {
        if (active) setIsLoadingBrandLogos(false);
      }
    }

    void loadBrandLogos();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setIsLoadingProducts(true);
      setProductLoadError(null);
      try {
        const supabase = createClient();
        const rows: BrandProductRow[] = [];
        const pageSize = 1000;

        for (let from = 0; ; from += pageSize) {
          const { data, error } = await supabase
            .from("products")
            .select("id, name, slug, category, image_src, brands(name, slug, status)")
            .eq("status", "published")
            .order("name", { ascending: true })
            .order("id", { ascending: true })
            .range(from, from + pageSize - 1);

          if (error) throw error;
          rows.push(...((data ?? []) as BrandProductRow[]));
          if (!data || data.length < pageSize) break;
        }

        if (!active) return;

        setProducts(
          rows.flatMap((product) => {
            const productBrand = Array.isArray(product.brands)
              ? product.brands[0]
              : product.brands;
            if (productBrand && productBrand.status !== "published") return [];

            return {
              id: product.id,
              name: product.name,
              slug: product.slug,
              category: product.category,
              image_src: product.image_src,
              brand: productBrand?.name ?? "Unbranded",
              brandSlug: productBrand?.slug ?? null,
            };
          })
        );
      } catch (error) {
        console.error("Unable to load public products from the products table.", error);
        if (active) {
          setProductLoadError("Products could not be loaded from the products table.");
        }
      } finally {
        if (active) setIsLoadingProducts(false);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(() => {
    const next = brand
      ? products.filter((item) => item.brandSlug === brand)
      : [...products];

    if (sort === "az") {
      next.sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "za") {
      next.sort((a, b) => b.name.localeCompare(a.name));
    }
    return next;
  }, [brand, products, sort]);

  return (
    <main className="flex-1 overflow-hidden bg-[#fff7f5] text-[#30231e]">
      <section className="relative isolate min-h-[245px] overflow-hidden border-b border-[#f2b9bc] bg-[linear-gradient(112deg,#fff1f2_0%,#fff8f4_54%,#ffe8e6_100%)] sm:min-h-[270px]">
        <div className="absolute -left-16 top-1/2 size-[340px] -translate-y-1/2 rounded-full border-[34px] border-[#ed1740]/10" />
        <div className="relative mx-auto flex min-h-[245px] max-w-[1280px] items-center px-5 py-7 sm:min-h-[270px] sm:px-8 lg:px-10">
          <div className="max-w-[570px]">
            <p className="flex items-center gap-3 text-xs font-bold tracking-[0.16em] text-[#b20f26] uppercase">
              Our Brands <span className="h-px w-32 bg-[#d68b82]" />
            </p>
            <h1 className="mt-1 font-serif text-[40px] leading-[0.92] font-bold tracking-tight sm:text-[46px]">
              Trusted Brands.
              <span className="block text-[40px] font-semibold italic text-[#d0122d] sm:text-[46px]">
                Exceptional Quality.
              </span>
            </h1>
            <p className="mt-3 max-w-[390px] text-[13px] leading-[1.35] text-[#392d28]">
              At Prokrate Trading Corporation, we partner with the world’s most
              respected brands to bring you premium coffee solutions for homes,
              businesses, and coffee professionals.
            </p>
            <Link
              href="#our-brands"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#d0122d] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#a91020]"
            >
              Explore Our Brands <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <section id="our-brands" className="px-4 pt-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1280px] overflow-hidden rounded-[20px] border border-[#f2ded7] bg-white/90 shadow-[0_8px_24px_rgba(114,39,35,.06)]">
          {isLoadingBrandLogos ? (
            <p role="status" className="px-4 py-8 text-center text-sm text-[#6f6259]">
              Loading brand logos…
            </p>
          ) : brandLogoLoadError ? (
            <p role="alert" className="px-4 py-8 text-center text-sm text-[#6f6259]">
              {brandLogoLoadError}
            </p>
          ) : brandBoardLogos.length === 0 ? (
            <p role="status" className="px-4 py-8 text-center text-sm text-[#6f6259]">
              No published brand logos are available.
            </p>
          ) : (
            <Carousel
              opts={{
                align: "start",
                loop: brandBoardLogos.length > 1,
                slidesToScroll: 1,
                duration: 60,
              }}
              setApi={setBrandCarousel}
              aria-label="Our brand partners"
            >
              <CarouselContent
                className={brandBoardLogos.length < 6 ? "ml-0 justify-center" : "ml-0"}
              >
                {brandBoardLogos.map((logo) => (
                  <CarouselItem
                    key={logo.id}
                    className="basis-1/2 border-r border-[#d5c7bf] pl-0 last:border-r-0 sm:basis-1/4 lg:basis-1/6"
                  >
                    <Link
                      href={`/brands?brand=${encodeURIComponent(logo.slug)}`}
                      aria-label={`Explore ${logo.name}`}
                      className="flex h-[128px] items-center justify-center px-3 py-3 transition hover:bg-[#fff1f1] sm:h-[154px]"
                    >
                      <Image
                        src={logo.logo_src}
                        alt={logo.name}
                        width={280}
                        height={120}
                        quality={100}
                        className="max-h-[96px] w-full object-contain object-center"
                        sizes="(min-width: 1024px) 210px, (min-width: 640px) 25vw, 50vw"
                      />
                    </Link>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )}
        </div>
      </section>

      <section
        id="brand-products"
        className="mx-auto max-w-[1280px] px-4 pt-7 pb-10 sm:px-6 md:pb-12 lg:px-8"
      >
          <div className="flex flex-col justify-between gap-4 border-t border-[#e6a1a0] pt-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-[#b20f26] uppercase">
                {selectedBrand ? `${selectedBrand} Collection` : "Full Collection"}
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#30231e] sm:text-3xl">
                {selectedBrand ? `${selectedBrand} Products` : "All Products"}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="brand-sort" className="text-sm text-[#463b35]">
                Sort by:
              </label>
              <div className="relative">
                <select
                  id="brand-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                  className="h-10 w-full min-w-0 appearance-none rounded-md border border-[#ead8cc] bg-white px-3 pr-9 text-sm text-[#5d514b] outline-none focus:border-[#d0122d] sm:w-[220px]"
                >
                  <option value="default">Choose an option...</option>
                  <option value="az">Name A–Z</option>
                  <option value="za">Name Z–A</option>
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-[#8b7b72]" />
              </div>
            </div>
          </div>

          {isLoadingProducts ? (
            <p role="status" className="mt-8 rounded-[20px] border border-[#f2ded7] bg-white/80 p-6 text-sm text-[#5d514b]">
              Loading products…
            </p>
          ) : productLoadError ? (
            <p role="alert" className="mt-8 rounded-[20px] border border-[#f2ded7] bg-white/80 p-6 text-sm text-[#5d514b]">
              {productLoadError}
            </p>
          ) : items.length ? (
            <>
              <div className="mt-6">
                <CatalogAd />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {items.map((item, index) => (
                  <Link
                    key={item.id}
                    href={`/products/${encodeURIComponent(item.slug)}`}
                    aria-label={`View details for ${item.name}`}
                    className="group flex aspect-[3/4] flex-col overflow-hidden rounded-[18px] border border-[#f0dfd7] bg-white shadow-[0_8px_24px_rgba(114,39,35,.05)] transition-shadow hover:shadow-[0_12px_30px_rgba(114,39,35,.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d0122d]"
                  >
                    <div className="relative min-h-0 flex-1">
                      {item.image_src ? (
                        <Image
                          src={item.image_src}
                          alt={`${item.name} from ${item.brand}`}
                          fill
                          preload={index < 5}
                          className="object-contain p-3 pt-6"
                          sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw"
                        />
                      ) : (
                        <div className="flex size-full flex-col items-center justify-center gap-2 bg-[#fff7f5] text-[#b8a49a]">
                          <Coffee aria-hidden="true" className="size-8" />
                          <span className="text-xs">Image unavailable</span>
                        </div>
                      )}
                    </div>
                    <p className="px-4 pb-2 text-[10px] font-semibold tracking-[0.12em] text-[#b20f26] uppercase">
                      {item.brand}
                    </p>
                    <p className="px-4 pb-1 text-[15px] text-[#463b35]">{item.name}</p>
                    <p className="px-4 pb-4 text-xs capitalize text-[#8b7b72]">
                      {item.category.replaceAll("_", " ")}
                    </p>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-8 rounded-[20px] border border-[#f2ded7] bg-white/80 p-6 text-sm text-[#5d514b]">
              No products listed for {selectedBrand ?? "this collection"} yet.
            </p>
          )}
      </section>
    </main>
  );
}
