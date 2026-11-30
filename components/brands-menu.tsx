"use client";

import { useEffect, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { createClient } from "@/lib/supabase/client";
import type { NavigationPopupContent } from "@/lib/navigation-menu-content";

type BrandLogo = {
  id: string;
  name: string;
  slug: string;
  logo_src: string;
  sort_order: number;
};

type BrandLogoRow = Omit<BrandLogo, "logo_src"> & { logo_src: string | null };

export function BrandsMenu({
  content,
  onNavigate,
}: {
  content: NavigationPopupContent;
  onNavigate?: () => void;
}) {
  const [brandLogos, setBrandLogos] = useState<BrandLogo[]>([]);
  const [carousel, setCarousel] = useState<CarouselApi | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!carousel || brandLogos.length < 2 || prefersReducedMotion) return;
    const timer = window.setInterval(() => carousel.scrollNext(), 4000);
    return () => window.clearInterval(timer);
  }, [brandLogos.length, carousel, prefersReducedMotion]);

  useEffect(() => {
    let active = true;

    async function loadBrandLogos() {
      setLoading(true);
      setError("");
      const { data, error: loadError } = await createClient()
        .from("brands")
        .select("id, name, slug, logo_src, sort_order")
        .eq("status", "published")
        .not("logo_src", "is", null)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });

      if (!active) return;
      if (loadError) {
        console.error("Unable to load public brand logos.", loadError);
        setError("Brand logos could not be loaded.");
      } else {
        setBrandLogos(
          ((data ?? []) as BrandLogoRow[]).filter(
            (brand): brand is BrandLogo =>
              typeof brand.logo_src === "string" && brand.logo_src.trim() !== ""
          )
        );
      }
      setLoading(false);
    }

    void loadBrandLogos();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#FCE4E7] px-3 py-3 sm:px-5">
      <div className="mx-auto max-w-[2000px] overflow-hidden rounded-[30px] border border-[#f5b5c0] bg-[linear-gradient(115deg,#fffafa_0%,#fff5f6_46%,#FCE4E7_100%)] shadow-[0_18px_40px_rgba(215,25,45,.16)]">
        <section className="bg-white/70 px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <span className="h-px flex-1 bg-[#e6a14e]" />
            <h2 className="shrink-0 font-serif text-[18px] font-bold tracking-[0.04em] text-[#c8102e] sm:text-[22px]">
              {content.featuredHeading || "FEATURED BRANDS"}
            </h2>
            <span className="h-px flex-1 bg-[#e6a14e]" />
          </div>

          {loading ? (
            <p role="status" className="py-8 text-center text-sm text-[#81666b]">
              Loading brand logos…
            </p>
          ) : error ? (
            <p role="alert" className="py-8 text-center text-sm text-red-700">
              {error}
            </p>
          ) : brandLogos.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#81666b]">
              No published brand logos are available.
            </p>
          ) : (
            <Carousel
              setApi={setCarousel}
              opts={{ align: "start", loop: true, slidesToScroll: 1 }}
              aria-label="All published brand logos"
              className="mt-4 px-10"
            >
              <CarouselContent>
                {brandLogos.map((brand) => (
                  <CarouselItem
                    key={brand.id}
                    className="basis-1/2 sm:basis-1/3 lg:basis-1/6"
                  >
                    <Link
                      href={`/brands?brand=${encodeURIComponent(brand.slug)}`}
                      onClick={onNavigate}
                      aria-label={`View ${brand.name} products`}
                      className="flex min-h-[100px] items-center justify-center rounded-[18px] border border-[#f9e1e4] bg-white/90 px-4 py-3 transition-shadow hover:shadow-[0_10px_22px_rgba(215,25,45,.12)] sm:min-h-[110px] sm:px-6"
                    >
                      <Image
                        src={brand.logo_src}
                        alt={brand.name}
                        width={300}
                        height={100}
                        sizes="(min-width: 1024px) 15vw, (min-width: 640px) 30vw, 45vw"
                        className="max-h-[62px] w-full object-contain"
                      />
                    </Link>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="left-0 z-10 border-[#edb9bf] bg-white/95 text-[#b20f26]" />
              <CarouselNext className="right-0 z-10 border-[#edb9bf] bg-white/95 text-[#b20f26]" />
            </Carousel>
          )}
        </section>
      </div>
    </div>
  );
}
