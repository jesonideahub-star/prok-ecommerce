"use client";

import { useEffect, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Diamond,
  GraduationCap,
  Headphones,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";

import { newsItems } from "@/lib/site";
import {
  isPublished,
  mapNewsRow,
  uniqueByTitle,
  type HomepageSection,
  type NewsCard,
} from "@/lib/cms/public";
import { createClient } from "@/lib/supabase/client";
import {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

type HomeSlide = {
  src: string;
  alt: string;
  eyebrow?: string;
  text?: string;
  title?: string;
  subtitle?: string;
  fit?: string;
  buttonLabel?: string;
  buttonHref?: string;
};

const coffeeCollectionCopy = {
  eyebrow: "Premium Quality",
  title: "Premium Coffee Collection",
  subtitle:
    "Elevate your coffee experience with the finest brands and professional equipment.",
  buttonLabel: "Shop the Collection",
  buttonHref: "/coffee",
};

const fallbackSlides: HomeSlide[] = [
  {
    src: "/images/hero-beans.png",
    alt: "Premium roasted coffee and professional coffee equipment",
    ...coffeeCollectionCopy,
  },
  {
    src: "/images/hero-espresso.png",
    alt: "Commercial espresso machine",
  },
  {
    src: "/images/hero-training.png",
    alt: "Barista training at the espresso bar",
  },
] as const;

const categories = [
  { title: "Café", body: "Premium coffee blends", href: "/coffee", src: "/images/cafe-interior.png", icon: Coffee },
  { title: "Restaurant", body: "Complete dining solutions", href: "/espresso-machines?use=restaurant", src: "/images/journeyman-cafe-supplied-3.jpg", icon: UtensilsCrossed },
  { title: "Espresso Machines", body: "Professional grade machines", href: "/espresso-machines", src: "/images/home-espresso-machine.png", icon: Wrench },
  { title: "Barista Training", body: "Learn from the experts", href: "/training", src: "/images/home-barista-training.png", icon: GraduationCap },
] as const;

const trust = [
  { icon: Diamond, title: "Premium Brands", body: "Trusted worldwide" },
  { icon: Truck, title: "Fast Delivery", body: "Across the Philippines" },
  { icon: Headphones, title: "Expert Support", body: "Always here to help" },
  { icon: ShieldCheck, title: "Secure Shopping", body: "Shop with confidence" },
] as const;

type TopSeller = {
  name: string;
  brand: string;
  category: string;
  href: string;
  src: string;
  slug: string;
};

type TrainingPromo = {
  title: string;
  description: string;
  href: string;
  buttonLabel: string;
  src: string;
};

const fallbackNews: NewsCard[] = newsItems.map((item, index) => ({
  id: `fallback-news-${index}`,
  featured: item.featured,
  tag: item.tag,
  date: item.date,
  title: item.title,
  excerpt: item.excerpt,
  href: item.href,
  src: item.src,
  alt: item.alt,
}));

const fallbackTrainingPromo: TrainingPromo = {
  title: "Barista Training",
  description: "Learn. Practice. Master.",
  href: "/training",
  buttonLabel: "Enroll Now",
  src: "/images/training-hero.png",
};

export function RoseHome() {
  const [slides, setSlides] = useState(fallbackSlides);
  const [index, setIndex] = useState(0);
  const [homepageSections, setHomepageSections] = useState<
    Record<string, HomepageSection>
  >({});
  const [topSellerCarousel, setTopSellerCarousel] = useState<CarouselApi | null>(null);
  const [topSellers, setTopSellers] = useState<TopSeller[]>([]);
  const [topSellersLoading, setTopSellersLoading] = useState(true);
  const [topSellersError, setTopSellersError] = useState(false);
  const [packageCarousel, setPackageCarousel] = useState<CarouselApi | null>(null);
  const [packageProducts, setPackageProducts] = useState<
    { name: string; src: string }[]
  >([]);
  const [packageProductsLoading, setPackageProductsLoading] = useState(true);
  const [packageProductsError, setPackageProductsError] = useState(false);
  const [trainingCardImage, setTrainingCardImage] = useState<string | null>(null);
  const [trainingPromo, setTrainingPromo] = useState(fallbackTrainingPromo);
  const [homepageNews, setHomepageNews] = useState(fallbackNews);
  const slide = slides[index] ?? slides[0];

  useEffect(() => {
    let active = true;

    async function loadHomepageSections() {
      const { data, error } = await createClient()
        .from("homepage_sections")
        .select("*")
        .order("sort_order");

      if (error) {
        console.error("Unable to load homepage section settings.", error);
        return;
      }
      if (!active) return;

      setHomepageSections(
        Object.fromEntries(
          (data ?? []).map((section) => [section.slug, section as HomepageSection])
        )
      );
    }

    void loadHomepageSections();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTopSellers() {
      try {
        const { data, error } = await createClient()
          .from("products")
          .select("name, slug, category, image_src, brands(name)")
          .eq("is_top_seller", true)
          .eq("status", "published")
          .in("category", ["espresso_machine", "grinder"])
          .not("image_src", "is", null)
          .order("created_at", { ascending: true });

        if (error) throw error;
        if (!active) return;

        setTopSellers(
          (data ?? []).flatMap((product) => {
            if (!product.image_src) return [];

            return [{
              name: product.name,
              slug: product.slug,
              category: product.category,
              brand: product.brands?.[0]?.name ?? "",
              href: product.category === "grinder" ? "/grinders" : "/espresso-machines",
              src: product.image_src,
            }];
          })
        );
      } catch (error) {
        console.error("Unable to load homepage top sellers from the products table.", error);
        if (active) setTopSellersError(true);
      } finally {
        if (active) setTopSellersLoading(false);
      }
    }

    void loadTopSellers();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTrainingCardImage() {
      const supabase = createClient();
      const { data: courses, error: coursesError } = await supabase
        .from("training_courses")
        .select("*")
        .order("sort_order");

      if (coursesError) {
        console.error("Unable to load homepage training courses.", coursesError);
      } else {
        const course = (courses ?? []).find((row) =>
          isPublished(row as Record<string, unknown>)
        );
        if (course) {
          if (!active) return;
          setTrainingPromo({
            title: course.title || fallbackTrainingPromo.title,
            description: course.description || fallbackTrainingPromo.description,
            href: course.enrollment_href || "/training",
            buttonLabel: "Enroll Now",
            src: course.image_src || fallbackTrainingPromo.src,
          });
          if (course.image_src) {
            setTrainingCardImage(course.image_src);
            return;
          }
        }
      }

      try {
        const bucket = supabase.storage.from("Barista_Training");
        const { data, error } = await bucket.list("", {
          limit: 1000,
          search: "website10.png",
        });

        if (error) throw error;

        const image = data?.find(
          (file) => file.id !== null && file.name.toLowerCase() === "website10.png"
        );

        if (!image) {
          throw new Error('The "website10.png" image was not found in the Barista_Training bucket.');
        }

        if (!active) return;

        const publicUrl = bucket.getPublicUrl(image.name).data.publicUrl;
        const cacheVersion = image.updated_at ?? image.created_at;
        setTrainingCardImage(
          cacheVersion
            ? `${publicUrl}?v=${encodeURIComponent(cacheVersion)}`
            : publicUrl
        );
      } catch (error) {
        console.error(
          'Unable to load "website10.png" from the Barista_Training bucket.',
          error
        );
      }
    }

    void loadTrainingCardImage();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadHomeScreens() {
      const supabase = createClient();
      const { data: screenRows, error: screensError } = await supabase
        .from("home_screens")
        .select("*")
        .order("sort_order", { ascending: true });

      if (screensError) {
        console.error("Unable to load homepage slides from the home_screens table.", screensError);
        return;
      }

      if (!active || !screenRows) return;

      const configuredSlides = screenRows.filter(
        (row) => row.enabled !== false && row.image_src
      );
      if (screenRows.length > 0 && configuredSlides.length === 0) {
        setSlides([]);
        setIndex(0);
        return;
      }
      if (configuredSlides.length === 0) return;

      setSlides(
        configuredSlides.map((row, slideIndex) => {
          const isCoffeeCollection =
            slideIndex === 0 && row.title === "Premium Coffee Collection";

          return {
            src: row.image_src,
            alt: row.alt || row.title || "Homepage banner image",
            eyebrow:
              row.eyebrow ||
              (isCoffeeCollection ? coffeeCollectionCopy.eyebrow : undefined),
            text: row.text || undefined,
            title: row.title || undefined,
            subtitle: row.subtitle || undefined,
            fit: row.fit || undefined,
            buttonLabel:
              (isCoffeeCollection && row.button_label === "Shop Now"
                ? coffeeCollectionCopy.buttonLabel
                : row.button_label) ||
              (isCoffeeCollection
                ? coffeeCollectionCopy.buttonLabel
                : undefined),
            buttonHref:
              (isCoffeeCollection &&
              row.button_href === "/espresso-machines" &&
              !row.link
                ? coffeeCollectionCopy.buttonHref
                : row.button_href) ||
              row.link ||
              (isCoffeeCollection ? coffeeCollectionCopy.buttonHref : undefined),
            ...(!row.subtitle && !row.text && isCoffeeCollection
              ? { subtitle: coffeeCollectionCopy.subtitle }
              : {}),
          };
        })
      );
      setIndex(0);
    }

    void loadHomeScreens();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 10000);

    return () => window.clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    if (!topSellerCarousel) return;

    const timer = window.setInterval(() => {
      topSellerCarousel.scrollNext();
    }, 4000);

    return () => window.clearInterval(timer);
  }, [topSellerCarousel]);

  useEffect(() => {
    if (!packageCarousel) return;

    const timer = window.setInterval(() => {
      packageCarousel.scrollNext();
    }, 6000);

    return () => window.clearInterval(timer);
  }, [packageCarousel]);

  useEffect(() => {
    let active = true;

    async function loadHomepageNews() {
      const { data, error } = await createClient()
        .from("news")
        .select("*")
        .order("sort_order");

      if (error) {
        console.error("Unable to load homepage news from Supabase.", error);
        return;
      }
      if (!active) return;

      setHomepageNews(
        uniqueByTitle(
          (data ?? [])
            .filter((row) => isPublished(row as Record<string, unknown>))
            .map((row) => mapNewsRow(row as Record<string, unknown>))
        )
          .slice(0, 3)
      );
    }

    void loadHomepageNews();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPackageProducts() {
      try {
        const supabase = createClient();
        const { data: packages, error: packagesError } = await supabase
          .from("package_deals")
          .select("id, product_id, sort_order")
          .not("product_id", "is", null)
          .order("sort_order");

        if (packagesError) throw packagesError;
        const productIds = [
          ...new Set(
            (packages ?? []).flatMap((item) =>
              item.product_id ? [item.product_id] : []
            )
          ),
        ];
        if (!productIds.length) {
          if (active) setPackageProducts([]);
          return;
        }

        const { data: products, error: productsError } = await supabase
          .from("products")
          .select("id, name, image_src")
          .in("id", productIds)
          .eq("status", "published")
          .not("image_src", "is", null);

        if (productsError) throw productsError;
        if (!active) return;

        const productsById = new Map((products ?? []).map((product) => [product.id, product]));
        setPackageProducts(
          (packages ?? []).flatMap((item) => {
            const product = item.product_id ? productsById.get(item.product_id) : undefined;
            return product?.image_src
              ? [{ name: product.name, src: product.image_src }]
              : [];
          })
        );
      } catch (error) {
        console.error("Unable to load selected homepage package products.", error);
        if (active) setPackageProductsError(true);
      } finally {
        if (active) setPackageProductsLoading(false);
      }
    }

    void loadPackageProducts();
    return () => {
      active = false;
    };
  }, []);

  function go(next: number) {
    setIndex((next + slides.length) % slides.length);
  }

  const sectionEnabled = (slug: string) =>
    homepageSections[slug]?.enabled !== false;
  const audienceSectionSlugs = [
    "audience-cafe",
    "audience-restaurant",
    "audience-machines",
    "audience-training",
  ];
  const homepageCategories = categories
    .map((item, categoryIndex) => {
      const section = homepageSections[audienceSectionSlugs[categoryIndex]];
      return {
        ...item,
        title: section?.title || item.title,
        body: section?.description || item.body,
        href: section?.button_href || item.href,
        src: section?.image_src || item.src,
        buttonLabel: section?.button_label || "Explore",
        enabled: section?.enabled !== false,
      };
    })
    .filter((item) => item.enabled);
  const homepageTrust = trust
    .map((item, index) => {
      const slug = ["trust-premium", "trust-delivery", "trust-support", "trust-secure"][index];
      const section = homepageSections[slug];
      return {
        ...item,
        title: section?.title || item.title,
        body: section?.description || item.body,
        enabled: section?.enabled !== false,
      };
    })
    .filter((item) => item.enabled);
  const promoSection = homepageSections.promo;
  const packageSection = homepageSections.packages;
  const topSellerSection = homepageSections["top-seller"];
  const trainingSection = homepageSections["training-card"];
  const coffeeSection = homepageSections["coffee-card"];
  const newsSection = homepageSections.news;
  const trainingTitle = trainingSection?.title || trainingPromo.title;
  const trainingDescription =
    trainingSection?.description || trainingPromo.description;
  const trainingHref =
    trainingSection?.button_href || trainingPromo.href || "/training";
  const trainingButtonLabel =
    trainingSection?.button_label || trainingPromo.buttonLabel;
  const trainingImage =
    trainingSection?.image_src || trainingCardImage || trainingPromo.src;
  const coffeeTitle = coffeeSection?.title || "Marcafé";
  const coffeeDescription =
    coffeeSection?.description ||
    "Premium Italian roasted coffee for every cup.";
  const coffeeHref = coffeeSection?.button_href || "/coffee";
  const coffeeButtonLabel = coffeeSection?.button_label || "Explore Coffee";
  const coffeeImage =
    coffeeSection?.image_src || "/images/marcafe-roasted-beans.png";

  return (
    <div className="overflow-hidden bg-[#FFF3F4] text-[#2b2118]">
      {sectionEnabled("hero") && slide ? (
      <section className="mx-auto max-w-[1920px] px-4 pt-4 sm:px-6 lg:px-8">
        <div className="relative h-[250px] overflow-hidden rounded-[10px] bg-[#D7192D] text-white sm:h-[340px] lg:h-[520px]">
          <Image
            src={slide.src}
            alt={slide.alt}
            fill
            priority
            unoptimized
            className={slide.fit === "contain" ? "object-contain" : "object-cover object-center"}
            sizes="100vw"
          />
          {slides.length > 1 ? (
            <>
          <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className="absolute top-1/2 left-3 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/15 text-white backdrop-blur-sm">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className="absolute top-1/2 right-3 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/15 text-white backdrop-blur-sm">
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {slides.map((item, dot) => (
              <button key={`${item.src}-${dot}`} type="button" aria-label={`Show slide ${dot + 1}`} onClick={() => setIndex(dot)} className={cn("h-2 rounded-full transition-all", dot === index ? "w-6 bg-white" : "w-2 bg-white/60")} />
            ))}
          </div>
            </>
          ) : null}
        </div>
      </section>
      ) : null}

      {sectionEnabled("featured") ? (
      <section className="mx-auto grid max-w-[1280px] gap-4 px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {homepageCategories.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.title}
              href={item.href}
              className={cn(
                "group relative h-[118px] overflow-hidden rounded-[10px] text-white",
                item.icon === Wrench ? "bg-[#174f4d]" : "bg-[#D7192D]"
              )}
            >
              <Image
                src={item.src}
                alt=""
                fill
                className={cn(
                  "transition duration-500 group-hover:scale-105",
                  item.icon === Wrench ? "object-contain" : "object-cover"
                )}
                sizes="25vw"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/72 via-black/38 to-black/10" />
              <div className="relative flex h-full items-start gap-3 p-4">
                <span className="mt-2 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#D7192D]">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block font-serif text-xl leading-tight">{item.title}</span>
                  <span className="mt-1 block text-xs text-white/90">{item.body}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium">{item.buttonLabel} <ChevronRight className="size-3" /></span>
                </span>
              </div>
            </Link>
          );
        })}
      </section>
      ) : null}

      {sectionEnabled("value-props") && homepageTrust.length > 0 ? (
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-[10px] bg-white px-4 py-5 ring-1 ring-[#FCE4E7] sm:grid-cols-2 lg:grid-cols-4 lg:px-2">
          {homepageTrust.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-3 border-[#FCE4E7] px-4 lg:not-last:border-r">
                <Icon className="size-8 shrink-0 text-[#D7192D]" strokeWidth={1.7} />
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#6f6259]">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      ) : null}

      {sectionEnabled("promo") ? (
      <section className="mx-auto max-w-[1280px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="relative h-[150px] overflow-hidden rounded-[10px] bg-gradient-to-r from-[#D7192D] to-[#b91427] text-white">
          <div className="relative z-10 px-7 py-5 sm:px-10">
            <p className="font-serif text-xl text-[#FCE4E7] italic">Limited Time Offer</p>
            <p className="mt-1 font-serif text-4xl leading-none font-semibold">{promoSection?.title || "Get 20% OFF"}</p>
            <p className="mt-2 text-sm">{promoSection?.description || "On selected coffee products"}</p>
            <Link href={promoSection?.button_href || "/coffee"} className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#D7192D]">
              {promoSection?.button_label || "Shop the Deal"} <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <div className="absolute right-[18%] bottom-0 hidden h-full w-[260px] sm:block">
            <Image src={promoSection?.image_src || "/images/marcafe-roasted-beans.png"} alt="" fill className="object-contain" sizes="260px" />
          </div>
          <div className="absolute right-0 bottom-0 h-full w-[36%] bg-[linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.08))]">
            <div className="absolute right-5 bottom-3 hidden font-serif text-2xl leading-tight italic text-white/90 sm:block">
              Better Coffee,<br />Greater Moments
            </div>
          </div>
        </div>
      </section>
      ) : null}

      {sectionEnabled("packages") ? (
      <section className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <div className="pt-2">
            <p className="text-xs font-semibold text-[#D7192D] uppercase">Package Deals</p>
            <h2 className="mt-1 font-serif text-3xl leading-[1.05] font-semibold text-[#2b2118]">{packageSection?.title || "More Value, More Savings"}</h2>
            <p className="mt-3 text-sm leading-5">{packageSection?.description || "Get the best deals on our premium coffee bundles."}</p>
            <Link href={packageSection?.button_href || "/espresso-machines"} className="mt-4 inline-flex rounded-full bg-[#D7192D] px-5 py-2.5 text-xs font-semibold text-white">{packageSection?.button_label || "Shop Bundles"} <ChevronRight className="ml-1 inline size-3.5" /></Link>
          </div>
          {packageProductsLoading ? (
            <p role="status" className="py-12 text-center text-sm text-[#6f6259]">
              Loading packages…
            </p>
          ) : packageProductsError ? (
            <p role="alert" className="py-12 text-center text-sm text-[#6f6259]">
              Packages couldn’t be loaded right now.
            </p>
          ) : packageProducts.length === 0 ? (
            <p role="status" className="py-12 text-center text-sm text-[#6f6259]">
              No package products are selected yet.
            </p>
          ) : (
            <Carousel
              opts={{ align: "start", loop: packageProducts.length > 1, slidesToScroll: 1, duration: 60 }}
              setApi={setPackageCarousel}
              className="min-w-0"
            >
              <CarouselContent className="ml-0">
                {packageProducts.map((item) => (
                  <CarouselItem key={item.src} className="basis-1/2 lg:basis-1/4">
                    <article className="h-full overflow-hidden rounded-lg bg-white px-3 pb-3 pt-2 text-center ring-1 ring-[#FCE4E7]">
                      <div className="relative h-[108px]">
                        <Image
                          src={item.src}
                          alt={item.name}
                          fill
                          className="object-contain p-2"
                          sizes="180px"
                        />
                      </div>
                      <h3 className="mt-2 text-sm font-semibold">{item.name}</h3>
                    </article>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )}
        </div>
      </section>
      ) : null}

      {sectionEnabled("top-seller") ? (
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_25%,#FFFFFF_0%,#FFF3F4_72%)] px-4 pb-36 pt-8 sm:px-6 lg:px-8">
          <div className="relative z-10 mx-auto max-w-[1280px]">
            <div className="relative mb-5 text-center">
              <div className="flex items-center justify-center gap-4">
                <span className="hidden h-px w-24 bg-[#FCE4E7] sm:block" />
                <h2 className="font-serif text-3xl font-bold tracking-wide text-[#D7192D] sm:text-4xl">
                  {(topSellerSection?.title || "TOP SELLERS").toUpperCase()}
                </h2>
                <span className="hidden h-px w-24 bg-[#FCE4E7] sm:block" />
              </div>
              <p className="mt-1 text-sm text-[#D7192D] sm:text-base">
                {topSellerSection?.description || "Our most loved espresso machines and grinders, trusted by coffee professionals worldwide."}
              </p>
            </div>

            {topSellersLoading ? (
              <p role="status" className="py-12 text-center text-sm text-[#77716d]">
                Loading top sellers…
              </p>
            ) : topSellersError ? (
              <p role="alert" className="py-12 text-center text-sm text-[#77716d]">
                Top sellers couldn’t be loaded right now.
              </p>
            ) : topSellers.length === 0 ? (
              <p role="status" className="py-12 text-center text-sm text-[#77716d]">
                No top sellers are available right now.
              </p>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Previous top sellers"
                  onClick={() => topSellerCarousel?.scrollPrev()}
                  className="absolute top-1/2 -left-3 z-20 hidden size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#D7192D] text-white shadow-md transition hover:bg-[#b91427] sm:flex"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <Carousel
                  opts={{ align: "start", loop: true, slidesToScroll: 1 }}
                  setApi={setTopSellerCarousel}
                  className="mx-3"
                >
                  <CarouselContent className="ml-0">
                    {[...topSellers, ...topSellers].map((item, index) => (
                      <CarouselItem
                        key={`${item.slug}-${index}`}
                        className="basis-full pl-0 pr-3 sm:basis-1/2 lg:basis-1/3 xl:basis-1/5"
                      >
                        <article className="rounded-2xl border border-[#FCE4E7] bg-white p-3 shadow-[0_5px_18px_rgba(215,25,45,0.08)] transition hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(215,25,45,0.14)]">
                          <Link href={item.href} className="group block">
                            <div className="relative h-[210px] overflow-hidden rounded-xl bg-white sm:h-[225px]">
                              <Image
                                src={item.src}
                                alt={item.name}
                                fill
                                className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.04]"
                                sizes="(min-width: 1280px) 18vw, (min-width: 640px) 40vw, 90vw"
                              />
                            </div>
                            <h3 className="mt-3 line-clamp-1 text-center font-serif text-lg font-semibold text-[#2b2118]">{item.name}</h3>
                            <p className="mt-1 text-center text-sm text-[#77716d]">{item.brand}</p>
                            <p className="mt-3 text-center text-xs font-medium text-[#D7192D]">
                              {item.category === "grinder" ? "Grinder" : "Espresso Machine"}
                            </p>
                          </Link>
                        </article>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                </Carousel>
                <button
                  type="button"
                  aria-label="Next top sellers"
                  onClick={() => topSellerCarousel?.scrollNext()}
                  className="absolute top-1/2 -right-3 z-20 hidden size-11 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#D7192D] text-white shadow-md transition hover:bg-[#b91427] sm:flex"
                >
                  <ChevronRight className="size-6" />
                </button>
              </div>
            )}

            <div className="mt-6 text-center">
              <Link href={topSellerSection?.button_href || "/espresso-machines"} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D7192D] px-8 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b91427]">
                {topSellerSection?.button_label || "View All Top Sellers"}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>

          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[145px] w-full"
            viewBox="0 0 1440 145"
            preserveAspectRatio="none"
          >
            <path d="M0 42 C130 65 235 135 410 129 C660 120 850 82 1050 34 C1210 -4 1330 0 1440 7 L1440 145 L0 145 Z" fill="#D7192D" />
            <path d="M0 40 C130 63 235 133 410 127 C660 118 850 80 1050 32 C1210 -6 1330 -2 1440 5" fill="none" stroke="#FCE4E7" strokeWidth="3" />
            <g fill="#b91427" stroke="#FCE4E7" strokeWidth="2">
              <ellipse cx="46" cy="82" rx="22" ry="12" transform="rotate(22 46 82)" />
              <ellipse cx="93" cy="102" rx="24" ry="13" transform="rotate(-16 93 102)" />
              <ellipse cx="145" cy="119" rx="21" ry="12" transform="rotate(28 145 119)" />
              <ellipse cx="191" cy="103" rx="19" ry="11" transform="rotate(-28 191 103)" />
              <ellipse cx="238" cy="127" rx="23" ry="12" transform="rotate(12 238 127)" />
              <ellipse cx="286" cy="115" rx="20" ry="11" transform="rotate(-18 286 115)" />
            </g>
            <g fill="none" stroke="#FCE4E7" strokeWidth="2">
              <path d="M32 77 Q48 80 58 89 M78 96 Q96 101 108 108 M133 113 Q146 119 156 125 M178 98 Q192 101 204 108 M220 122 Q238 127 252 132 M270 111 Q286 115 299 121" />
            </g>
            <g fill="#FCE4E7">
              <path d="M0 110 C28 75 58 70 88 82 C66 108 36 123 0 123Z" />
              <path d="M26 143 C48 106 79 96 111 103 C91 132 62 146 26 151Z" />
              <path d="M203 145 C224 113 254 106 283 114 C267 139 241 151 211 153Z" />
            </g>
          </svg>
      </section>
      ) : null}

      {sectionEnabled("training-card") || sectionEnabled("coffee-card") ? (
      <section className="mx-auto grid max-w-[1280px] gap-4 px-4 pb-5 sm:px-6 lg:grid-cols-[1fr_1fr] lg:px-8">
        {sectionEnabled("training-card") ? (
        <Link href={trainingHref} className="relative min-h-[190px] overflow-hidden rounded-[10px] bg-[#D7192D] text-white">
          <div className="relative z-10 p-5">
            <GraduationCap className="mb-2 size-7" />
            <h2 className="font-serif text-2xl">{trainingTitle}</h2>
            <p className="text-xs">{trainingDescription}</p>
            <span className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-[11px] font-semibold text-[#D7192D]">{trainingButtonLabel}</span>
          </div>
          <div className="absolute right-0 top-0 h-full w-[48%]">
            <Image
              src={trainingImage}
              alt="Barista training session"
              fill
              className="object-cover"
              sizes="340px"
            />
          </div>
        </Link>
        ) : null}
        {sectionEnabled("coffee-card") ? (
        <Link href={coffeeHref} className="relative min-h-[190px] overflow-hidden rounded-[10px] bg-white ring-1 ring-[#FCE4E7]">
          <div className="relative z-10 p-5">
            <Coffee className="mb-2 size-7 text-[#D7192D]" />
            <h2 className="font-serif text-2xl">{coffeeTitle}</h2>
            <p className="text-xs">{coffeeDescription}</p>
            <span className="mt-3 inline-block rounded-full bg-[#FCE4E7] px-4 py-2 text-[11px] font-semibold text-[#D7192D]">{coffeeButtonLabel}</span>
          </div>
          <div className="absolute right-0 bottom-0 h-full w-[48%]">
            <Image src={coffeeImage} alt="" fill className="object-contain" sizes="320px" />
          </div>
        </Link>
        ) : null}
      </section>
      ) : null}

      {sectionEnabled("news") && homepageNews.length > 0 ? (
      <section id="news" className="mx-auto max-w-[1280px] px-4 pb-6 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-serif text-2xl text-[#D7192D]">{newsSection?.title || "Latest News"}</h2>
          <p className="text-xs text-[#6f6259]">{newsSection?.description || "Coffee tips, industry insights, and company updates."}</p>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {homepageNews.map((item) => (
            <Link key={item.id} href={item.href} className="flex gap-3 rounded-lg bg-white p-3 ring-1 ring-[#FCE4E7]">
              <div className="relative h-[92px] w-[130px] shrink-0 overflow-hidden rounded-md">
                <Image src={item.src} alt={item.alt} fill className="object-cover" sizes="130px" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-[#6f6259]">{item.date}</p>
                <h3 className="mt-1 line-clamp-2 text-xs font-semibold leading-4">{item.title}</h3>
                <span className="mt-2 block text-[10px] font-semibold text-[#D7192D]">Read More <ChevronRight className="inline size-3" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      ) : null}

    </div>
  );
}
