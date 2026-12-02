"use client";

import { useEffect, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Diamond,
  GraduationCap,
  Headphones,
  Home,
  Hotel,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
} from "lucide-react";

import {
  isPublished,
  mapEventRow,
  mapNewsRow,
  uniqueByTitle,
  type HomepageSection,
  type NewsCard,
} from "@/lib/cms/public";
import {
  parseSliderCanvasElements,
  type SliderCanvasElement,
} from "@/lib/cms/homepage-slider";
import { NewArrival } from "@/components/new-arrival";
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
  backgroundColor?: string;
  textColor?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  buttonColor?: string;
  canvasElements?: SliderCanvasElement[];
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
  { slug: "audience-hotel", title: "Hotel", body: "Coffee solutions for every guest.", href: "/espresso-machines?use=hotel", icon: Hotel },
  { slug: "audience-restaurant", title: "Restaurant", body: "Complete dining solutions.", href: "/espresso-machines?use=restaurant", icon: UtensilsCrossed },
  { slug: "audience-home", title: "Home", body: "Bring café-quality coffee home.", href: "/espresso-machines?use=home", icon: Home },
  { slug: "audience-office", title: "Office", body: "Coffee for your team's workday.", href: "/espresso-machines?use=office", icon: Briefcase },
  { slug: "audience-cafe", title: "Café", body: "Premium coffee blends.", href: "/coffee", icon: Coffee },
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

type HomepagePackageCard = {
  id: string;
  name: string;
  subtitle: string | null;
  src: string;
  alt: string;
  imageFit: "contain" | "cover";
  price: number | null;
  priceBefore: number | null;
};

function formatPeso(value: number) {
  return `₱${Math.round(value).toLocaleString("en-PH")}`;
}

function validHexColor(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value)
    ? value
    : fallback;
}

function opacityOrFallback(value: unknown, fallback: number) {
  const opacity = Number(value);
  return Number.isFinite(opacity)
    ? Math.min(100, Math.max(0, opacity))
    : fallback;
}

type TrainingPromo = {
  title: string;
  description: string;
  href: string;
  buttonLabel: string;
  src: string;
};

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
  const [packageProducts, setPackageProducts] = useState<HomepagePackageCard[]>([]);
  const [addedPackageIds, setAddedPackageIds] = useState<string[]>([]);
  const [packageProductsLoading, setPackageProductsLoading] = useState(true);
  const [packageProductsError, setPackageProductsError] = useState(false);
  const [trainingCardImage, setTrainingCardImage] = useState<string | null>(null);
  const [trainingPromo, setTrainingPromo] = useState(fallbackTrainingPromo);
  const [homepageNews, setHomepageNews] = useState<NewsCard[]>([]);
  const slide = slides[index] ?? slides[0];
  const slideHasCopy = Boolean(
    slide?.canvasElements === undefined &&
      (slide?.eyebrow ||
        slide?.text ||
        slide?.title ||
        slide?.subtitle ||
        slide?.buttonLabel)
  );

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
          if (active) setTrainingCardImage(fallbackTrainingPromo.src);
          return;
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
        if (active) setTrainingCardImage(fallbackTrainingPromo.src);
      }
    }

    void loadTrainingCardImage();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let hasLoadedHomeScreens = false;
    let latestHomeScreensRequest = 0;
    const supabase = createClient();

    async function loadHomeScreens() {
      const requestId = ++latestHomeScreensRequest;
      const { data: screenRows, error: screensError } = await supabase
        .from("home_screens")
        .select("*")
        .order("sort_order", { ascending: true });

      if (screensError) {
        console.error("Unable to load homepage slides from the home_screens table.", screensError);
        return;
      }

      if (!active || !screenRows || requestId !== latestHomeScreensRequest) return;

      const configuredSlides = screenRows.filter(
        (row) =>
          row.enabled !== false &&
          (row.image_src || parseSliderCanvasElements(row.canvas_elements).length > 0)
      );
      if (screenRows.length > 0 && configuredSlides.length === 0) {
        hasLoadedHomeScreens = true;
        setSlides([]);
        setIndex(0);
        return;
      }
      if (configuredSlides.length === 0) {
        if (hasLoadedHomeScreens) {
          setSlides([]);
          setIndex(0);
        }
        hasLoadedHomeScreens = true;
        return;
      }

      hasLoadedHomeScreens = true;
      setSlides(
        configuredSlides.map((row, slideIndex) => {
          const isCoffeeCollection =
            slideIndex === 0 && row.title === "Premium Coffee Collection";

          return {
            src: row.image_src || "",
            alt: row.alt || row.title || "Homepage banner image",
            eyebrow:
              row.eyebrow ||
              (isCoffeeCollection ? coffeeCollectionCopy.eyebrow : undefined),
            text: row.text || undefined,
            title: row.title || undefined,
            subtitle: row.subtitle || undefined,
            fit: row.fit || undefined,
            backgroundColor: validHexColor(row.background_color, "#D7192D"),
            textColor: validHexColor(row.text_color, "#FFFFFF"),
            overlayColor: validHexColor(row.overlay_color, "#000000"),
            overlayOpacity: opacityOrFallback(row.overlay_opacity, 30),
            buttonColor: validHexColor(row.button_color, "#A20D21"),
            canvasElements: parseSliderCanvasElements(row.canvas_elements),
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
    const channel = supabase
      .channel("homepage-sliders-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "home_screens" },
        () => void loadHomeScreens()
      )
      .subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Live homepage slider updates are unavailable.", error);
        }
      });
    const refreshVisiblePage = () => {
      if (document.visibilityState === "visible") void loadHomeScreens();
    };
    window.addEventListener("focus", refreshVisiblePage);
    document.addEventListener("visibilitychange", refreshVisiblePage);

    return () => {
      active = false;
      window.removeEventListener("focus", refreshVisiblePage);
      document.removeEventListener("visibilitychange", refreshVisiblePage);
      void supabase.removeChannel(channel);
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
      const supabase = createClient();
      const [newsResult, eventsResult] = await Promise.all([
        supabase.from("news").select("*").order("sort_order"),
        supabase.from("events").select("*").order("sort_order"),
      ]);

      if (newsResult.error || eventsResult.error) {
        console.error(
          "Unable to load homepage news and events from Supabase.",
          newsResult.error ?? eventsResult.error
        );
        return;
      }
      if (!active) return;

      const stories = [
        ...(newsResult.data ?? [])
          .filter((row) => isPublished(row as Record<string, unknown>))
          .map((row) => ({
            ...mapNewsRow(row as Record<string, unknown>),
            sortOrder: row.sort_order,
          })),
        ...(eventsResult.data ?? [])
          .filter((row) => isPublished(row as Record<string, unknown>))
          .map((row) => {
            const event = mapEventRow(row as Record<string, unknown>);
            return {
              id: `event-${event.id}`,
              featured: event.featured,
              tag: event.category,
              date: event.date.slice(0, 4),
              title: event.title,
              excerpt: event.description,
              href: event.registration_href || "/news-events",
              src: event.src,
              alt: event.title,
              sortOrder: row.sort_order,
            };
          }),
      ].sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder
      );

      setHomepageNews(
        uniqueByTitle(stories).slice(0, 3)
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
          .select("id, title, subtitle, image_src, image_alt, product_id, price_before, price_after, machine_only, machine_before, sort_order")
          .order("sort_order");

        if (packagesError) throw packagesError;
        const productIds = [
          ...new Set(
            (packages ?? []).flatMap((item) =>
              item.product_id ? [item.product_id] : []
            )
          ),
        ];
        const { data: products, error: productsError } = productIds.length
          ? await supabase
              .from("products")
              .select("id, name, image_src, price")
              .in("id", productIds)
              .eq("status", "published")
              .not("image_src", "is", null)
          : { data: [], error: null };
        if (productsError) throw productsError;
        if (!active) return;

        const productsById = new Map((products ?? []).map((product) => [product.id, product]));
        setPackageProducts(
          (packages ?? []).flatMap((item) => {
            const product = item.product_id ? productsById.get(item.product_id) : undefined;
            const src = product?.image_src || item.image_src;
            if (!src) return [];
            return [{
              id: item.id,
              name: item.title,
              subtitle: item.subtitle,
              src,
              alt: product?.image_src
                ? product.name
                : item.image_alt || item.title,
              imageFit: product?.image_src ? "contain" : "cover",
              price: item.price_after ?? item.machine_only ?? product?.price ?? null,
              priceBefore: item.price_before ?? item.machine_before ?? null,
            }];
          })
        );
      } catch (error) {
        console.error("Unable to load homepage package promotions.", error);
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
  const homepageCategories = categories
    .map((item) => {
      const section = homepageSections[item.slug];
      return {
        ...item,
        title: section?.title || item.title,
        body: section?.description || item.body,
        href: section?.button_href || item.href,
        src: section?.image_src || null,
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
  const packageHasSeedDefaults =
    packageSection?.title === "Package Deals" &&
    packageSection.description === "Machine, grinder, training, and freebies";
  const packageTitle = packageHasSeedDefaults
    ? "More Value, More Savings"
    : packageSection?.title || "More Value, More Savings";
  const packageDescription = packageHasSeedDefaults
    ? "Find the best deals on our premium coffee bundles."
    : packageSection?.description || "Find the best deals on our premium coffee bundles.";
  const packageButtonHref =
    packageSection?.button_href === "/#packages"
      ? "/espresso-machines"
      : packageSection?.button_href || "/espresso-machines";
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
      <section className="mx-auto w-full max-w-[1920px] px-4 pt-4 sm:px-6 lg:px-8">
        <div
          className="relative mx-auto min-h-[220px] max-h-[520px] w-full overflow-hidden rounded-[10px] text-white"
          style={{
            aspectRatio: "3 / 1",
            containerType: "inline-size",
            backgroundColor: slide.backgroundColor || "#D7192D",
          }}
        >
          {slide.src ? (
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority
              unoptimized
              className={cn(
                "object-center",
                slide.fit === "contain" ? "object-contain" : "object-cover"
              )}
              sizes="100vw"
            />
          ) : null}
          {slide.src && slide.overlayOpacity && slide.overlayOpacity > 0 ? (
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: slide.overlayColor || "#000000",
                opacity: slide.overlayOpacity / 100,
              }}
            />
          ) : null}
          {slide.canvasElements?.length ? (
            slide.canvasElements.map((element, layerIndex) => {
              const layerStyle = {
                position: "absolute" as const,
                left: `${element.x}%`,
                top: `${element.y}%`,
                width: `${element.width}%`,
                zIndex: layerIndex + 10,
                ...(element.type === "text"
                  ? { fontSize: `${(element.fontSize / 1024) * 100}cqw` }
                  : { height: `${element.height}%` }),
              };

              if (element.type === "image") {
                return element.src ? (
                  <div key={element.id} style={layerStyle}>
                    <Image
                      src={element.src}
                      alt={element.alt}
                      fill
                      unoptimized
                      className={
                        element.fit === "contain"
                          ? "object-contain object-center"
                          : "object-cover object-center"
                      }
                      sizes="20vw"
                    />
                  </div>
                ) : null;
              }

              if (element.type === "button") {
                return (
                  <Link
                    key={element.id}
                    href={element.href || "/"}
                    className="flex items-center justify-center overflow-hidden rounded-full px-2 text-center font-semibold shadow-md transition hover:brightness-90"
                    style={{
                      ...layerStyle,
                      color: element.textColor,
                      backgroundColor: element.backgroundColor,
                      fontSize: `${(element.fontSize / 1024) * 100}cqw`,
                    }}
                  >
                    {element.content}
                  </Link>
                );
              }

              return (
                <div
                  key={element.id}
                  className="whitespace-pre-wrap break-words leading-tight"
                  style={{
                    ...layerStyle,
                    color: element.color,
                    fontFamily:
                      element.fontFamily === "serif" ? "Georgia, serif" : undefined,
                    fontWeight: element.fontWeight,
                    textAlign: element.align,
                  }}
                >
                  {element.content}
                </div>
              );
            })
          ) : null}
          {slideHasCopy ? (
            <>
              <div
                className="absolute inset-0 z-10 flex items-center px-10 py-8 sm:px-16"
                style={{ color: slide.textColor || "#FFFFFF" }}
              >
                <div className="max-w-[620px]">
                  {slide.eyebrow ? (
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase sm:text-sm">
                      {slide.eyebrow}
                    </p>
                  ) : null}
                  {slide.title ? (
                    <h1 className="mt-2 font-serif text-2xl leading-tight font-bold drop-shadow sm:text-4xl lg:text-5xl">
                      {slide.title}
                    </h1>
                  ) : null}
                  {slide.text ? (
                    <p className="mt-2 text-sm leading-relaxed drop-shadow sm:text-base">
                      {slide.text}
                    </p>
                  ) : null}
                  {slide.subtitle ? (
                    <p className="mt-2 max-w-[48ch] text-xs leading-relaxed opacity-95 drop-shadow sm:text-sm">
                      {slide.subtitle}
                    </p>
                  ) : null}
                  {slide.buttonLabel ? (
                    <Link
                      href={slide.buttonHref || "/espresso-machines"}
                      className="mt-4 inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-90"
                      style={{ backgroundColor: slide.buttonColor || "#A20D21" }}
                    >
                      {slide.buttonLabel}
                    </Link>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
          {slides.length > 1 ? (
            <>
              <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className="absolute top-1/2 left-3 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/15 text-white backdrop-blur-sm">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className="absolute top-1/2 right-3 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/15 text-white backdrop-blur-sm">
                <ChevronRight className="size-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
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
      <section className="mx-auto grid max-w-[1280px] gap-4 px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
        {homepageCategories.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.slug}
              href={item.href}
              className="group relative h-[118px] overflow-hidden rounded-[10px] bg-[#D7192D] text-white"
            >
              {item.src ? (
                <Image
                  src={item.src}
                  alt=""
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(min-width: 1024px) 20vw, 50vw"
                />
              ) : null}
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

      {promoSection?.enabled ? (
      <section className="mx-auto max-w-[1280px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="relative h-[150px] overflow-hidden rounded-[10px] bg-gradient-to-r from-[#D7192D] to-[#b91427] text-white">
          <div className="relative z-10 px-7 py-5 sm:px-10">
            <p className="font-serif text-xl text-[#FCE4E7] italic">{promoSection.eyebrow || "Limited Time Offer"}</p>
            <p className="mt-1 font-serif text-4xl leading-none font-semibold">{promoSection.title || "Get 20% OFF"}</p>
            <p className="mt-2 text-sm">{promoSection.description || "On selected coffee products"}</p>
            <Link href={promoSection.button_href || "/coffee"} className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#D7192D]">
              {promoSection.button_label || "Shop the Deal"} <ChevronRight className="size-3.5" />
            </Link>
          </div>
          {promoSection.image_src ? (
            <div className="absolute right-[18%] bottom-0 hidden h-full w-[260px] sm:block">
              <Image src={promoSection.image_src} alt="" fill className="object-contain" sizes="260px" />
            </div>
          ) : null}
          <div className="absolute right-0 bottom-0 h-full w-[36%] bg-[linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.08))]">
            <div className="absolute right-5 bottom-3 hidden font-serif text-2xl leading-tight italic text-white/90 sm:block">
              <span className="whitespace-pre-line">{promoSection.tagline || "Better Coffee,\nGreater Moments"}</span>
            </div>
          </div>
        </div>
      </section>
      ) : null}

      {sectionEnabled("packages") ? (
      <section className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid min-h-[192px] gap-3 overflow-hidden rounded-[18px] border border-[#f3dfd1] bg-[linear-gradient(110deg,#fff0e5_0%,#fff8f1_52%,#f9e1d1_100%)] p-2.5 min-[900px]:grid-cols-[230px_minmax(0,1fr)]">
          <div className="flex flex-col justify-center px-3 py-3 sm:px-5">
            <p className="text-[11px] font-bold tracking-wide text-[#bb1022] uppercase">Package Deals</p>
            <h2 className="mt-1 font-serif text-[27px] leading-[1.02] font-bold text-[#9f1820] sm:text-[30px]">
              {packageTitle}
            </h2>
            <p className="mt-2 max-w-[200px] text-[12px] leading-[1.35] text-[#3d302b]">
              {packageDescription}
            </p>
            <Link
              href={packageButtonHref}
              className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-[#b00016] px-4 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#8f0012]"
            >
              {packageSection?.button_label || "Shop Bundles"} <ChevronRight className="size-3.5" />
            </Link>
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
              No package promotions are available to display yet.
            </p>
          ) : (
            <Carousel
              opts={{ align: "start", loop: packageProducts.length > 1, slidesToScroll: 1, duration: 60 }}
              setApi={setPackageCarousel}
              className="min-w-0 self-center px-0.5"
            >
              <CarouselContent className="ml-0">
                {packageProducts.map((item) => {
                  const discount =
                    item.price !== null &&
                    item.priceBefore !== null &&
                    item.priceBefore > item.price
                      ? Math.round(((item.priceBefore - item.price) / item.priceBefore) * 100)
                      : null;
                  const added = addedPackageIds.includes(item.id);

                  return (
                    <CarouselItem
                      key={item.id}
                      className="basis-[58%] pl-2 sm:basis-[44%] md:basis-1/3 min-[900px]:basis-1/4"
                    >
                      <article className="relative flex h-full min-h-[174px] flex-col overflow-hidden rounded-[14px] border border-[#f0ded3] bg-white px-2.5 pb-2.5 pt-2 text-center shadow-[0_2px_8px_rgba(114,39,35,0.06)]">
                        {discount !== null ? (
                          <span className="absolute top-2 right-2 z-10 rounded-full bg-[#b00016] px-2 py-0.5 text-[9px] font-bold text-white">
                            Save {discount}%
                          </span>
                        ) : null}
                        <div className="relative h-[76px] shrink-0">
                          <Image
                            src={item.src}
                            alt={item.alt}
                            fill
                            className={item.imageFit === "contain" ? "object-contain p-1" : "object-cover"}
                            sizes="(min-width: 1024px) 220px, 44vw"
                          />
                        </div>
                        <h3 className="mt-1 line-clamp-2 min-h-[28px] text-[11px] leading-[1.2] font-bold text-[#2b2118] sm:text-xs">
                          {item.name}
                        </h3>
                        {item.subtitle ? (
                          <p className="mt-0.5 line-clamp-1 text-[9px] leading-tight text-[#6f6259]">
                            {item.subtitle}
                          </p>
                        ) : null}
                        <div className="mt-auto flex items-center justify-between gap-1.5 pt-2">
                          <div className="min-w-0 text-left">
                            <p className="truncate text-[11px] font-extrabold text-[#b00016]">
                              {item.price !== null ? formatPeso(item.price) : "Contact for price"}
                            </p>
                            {discount !== null && item.priceBefore !== null ? (
                              <p className="text-[8px] text-zinc-400 line-through">
                                {formatPeso(item.priceBefore)}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            aria-label={`${added ? "Added" : "Add"} ${item.name} to cart`}
                            onClick={() =>
                              setAddedPackageIds((current) =>
                                current.includes(item.id) ? current : [...current, item.id]
                              )
                            }
                            className="shrink-0 rounded-full bg-[#b00016] px-2.5 py-1.5 text-[9px] font-semibold text-white transition-colors hover:bg-[#8f0012] sm:text-[10px]"
                          >
                            {added ? "Added" : "Add to Cart"}
                          </button>
                        </div>
                        {added ? (
                          <span role="status" className="sr-only">
                            {item.name} added to cart.
                          </span>
                        ) : null}
                      </article>
                    </CarouselItem>
                  );
                })}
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
              alt={trainingTitle}
              fill
              className="object-cover"
              sizes="340px"
            />
          </div>
        </Link>
        ) : null}
        {sectionEnabled("coffee-card") ? (
        <Link href={coffeeHref} className="relative min-h-[190px] overflow-hidden rounded-[10px] bg-[#FCE4E7] ring-1 ring-[#FCE4E7]">
          <div className="relative z-10 p-5">
            <Coffee className="mb-2 size-7 text-[#D7192D]" />
            <h2 className="font-serif text-2xl">{coffeeTitle}</h2>
            <p className="text-xs">{coffeeDescription}</p>
            <span className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-[11px] font-semibold text-[#D7192D]">{coffeeButtonLabel}</span>
          </div>
          <div className="absolute right-0 bottom-0 h-full w-[48%]">
            <Image src={coffeeImage} alt={coffeeTitle} fill className="object-contain" sizes="320px" />
          </div>
        </Link>
        ) : null}
      </section>
      ) : null}

      {sectionEnabled("new-arrival") ? (
        <NewArrival
          title={homepageSections["new-arrival"]?.title}
          description={homepageSections["new-arrival"]?.description}
        />
      ) : null}

      {sectionEnabled("news") && homepageNews.length > 0 ? (
        <section id="news" className="bg-[#fff6f6] px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1920px]">
            <header className="text-center">
              <h2 className="font-serif text-3xl text-[#D7192D] md:text-[2.25rem]">
                {newsSection?.title || "News & Events"}
              </h2>
              <p className="mt-1 text-sm text-[#6f6259] md:text-base">
                {newsSection?.description || "Latest news on the homepage"}
              </p>
            </header>
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {homepageNews.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group flex min-h-[190px] gap-4 rounded-2xl border border-[#f7d8dc] bg-white p-4 transition-shadow hover:shadow-[0_8px_24px_rgba(108,43,48,.12)]"
                >
                  <div className="relative h-[143px] w-[36%] shrink-0 overflow-hidden rounded-xl">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      sizes="(min-width: 1024px) 12vw, 36vw"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start">
                    <p className="text-sm text-[#6f6259]">{item.date}</p>
                    <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[#2b2118] md:text-lg">
                      {item.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#6f6259]">
                      {item.excerpt}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-[#D7192D]">
                      Read More
                      <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

    </div>
  );
}
