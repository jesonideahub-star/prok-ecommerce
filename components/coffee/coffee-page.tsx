"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import { ChevronDown, LoaderCircle, RotateCcw } from "lucide-react";

import { CatalogAd } from "@/components/ads/catalog-ad";
import { CatalogProductCard } from "@/components/catalog-product-card";
import {
  defaultMarcafeHeroTemplate,
  normalizeMarcafeHeroTemplate,
  safeHeroColor,
  type MarcafeHeroTemplate,
} from "@/lib/cms/marcafe-hero";
import {
  coffeeCatalogCopy,
  coffeeCategories,
  coffeeProducts,
  coffeeTabCopy,
} from "@/lib/site";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type SortKey = "default" | "az" | "za";
type CoffeeProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: "beans" | "pods";
  detail?: string;
  brews: readonly string[];
  src: string;
};

type CoffeeProductRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  image_src: string | null;
  coffee_category: string | null;
  brews: string[] | null;
  brands:
    | { name: string; slug: string }
    | { name: string; slug: string }[]
    | null;
};

type CoffeePageCard = {
  id: string;
  slug: "beans" | "pods";
  title: string;
  caption: string;
  image_src: string;
  image_alt: string;
  overlay: "accent" | "white";
  sort_order: number;
};

const defaultCoffeeCards: CoffeePageCard[] = coffeeCategories.map(
  (category, index) => ({
    id: category.slug,
    slug: category.slug,
    title: category.title,
    caption: category.caption,
    image_src: category.src,
    image_alt: category.title,
    overlay: category.overlay === "orange" ? "accent" : "white",
    sort_order: index,
  })
);

function CoffeeHeroBanner({
  template,
  title,
  description,
  overlaySrc,
}: {
  template: MarcafeHeroTemplate;
  title: string;
  description: string;
  overlaySrc?: string;
}) {
  const imageLayers = [
    {
      src: template.left_image_src,
      alt: template.left_image_alt,
      x: template.left_x,
      y: template.left_y,
      width: template.left_width,
      height: template.left_height,
    },
    {
      src: template.right_image_src,
      alt: template.right_image_alt,
      x: template.right_x,
      y: template.right_y,
      width: template.right_width,
      height: template.right_height,
    },
  ];

  return (
    <section
      className="relative isolate overflow-hidden"
      style={{
        background: `linear-gradient(112deg, ${safeHeroColor(
          template.background_start,
          defaultMarcafeHeroTemplate.background_start
        )}, ${safeHeroColor(
          template.background_end,
          defaultMarcafeHeroTemplate.background_end
        )})`,
      }}
    >
      {overlaySrc ? (
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <Image
            src={overlaySrc}
            alt=""
            fill
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#fff6ee]/65 via-[#fff6ee]/90 to-[#fff6ee]" />
        </div>
      ) : null}
      <div className="pointer-events-none absolute -top-24 left-[-8%] size-[420px] rounded-full bg-white/40 blur-3xl" />
      <div className="pointer-events-none absolute top-10 right-[-6%] size-[360px] rounded-full bg-[#c4a882]/20 blur-3xl" />
      {!overlaySrc ? (
        <div className="pointer-events-none absolute inset-0 hidden lg:block">
          {imageLayers.map((item, index) =>
            item.src ? (
              <div
                key={`${item.src}-${index}`}
                className="absolute animate-fade-up"
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: `${item.width}%`,
                  height: `${item.height}%`,
                  animationDelay: `${index * 180}ms`,
                }}
              >
                <div className="relative h-full w-full animate-machine-float">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    className="object-contain drop-shadow-[0_24px_40px_rgba(80,50,20,0.18)]"
                    sizes="190px"
                  />
                </div>
              </div>
            ) : null
          )}
        </div>
      ) : null}
      <div className="relative mx-auto flex min-h-[240px] max-w-[1240px] flex-col justify-center px-5 py-10 md:min-h-[280px] md:px-8 md:py-12">
        <p
          className="animate-fade-up text-xs font-semibold tracking-[0.28em] uppercase"
          style={{
            color: safeHeroColor(
              template.eyebrow_color,
              defaultMarcafeHeroTemplate.eyebrow_color
            ),
          }}
        >
          {template.eyebrow}
        </p>
        <h1
          key={title}
          className="mt-3 max-w-[20ch] animate-fade-up font-serif text-4xl font-bold tracking-tight md:text-[3.25rem]"
          style={{
            color: safeHeroColor(
              template.text_color,
              defaultMarcafeHeroTemplate.text_color
            ),
          }}
        >
          {title}
        </h1>
        <p
          className="mt-4 max-w-[52ch] animate-fade-up text-[15px] leading-7 [animation-delay:90ms]"
          style={{
            color: safeHeroColor(
              template.text_color,
              defaultMarcafeHeroTemplate.text_color
            ),
          }}
        >
          {description}
        </p>
      </div>
    </section>
  );
}

function normalizeCoffeeName(value: string) {
  return value
    .replace(/^product-/i, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function canonicalCoffeeProductName(name: string) {
  const normalized = normalizeCoffeeName(name).replace(/^marcafe/, "");
  const aliases: Record<string, string> = {
    caffedecaffeinato: "decaffeinato",
    decaffeinated: "decaffeinato",
    idillo: "idillio",
    miscelaspeciale: "miscela",
  };

  return aliases[normalized] ?? normalized;
}

async function loadCoffeeProducts(): Promise<CoffeeProduct[]> {
  const supabase = createClient();
  const rows: CoffeeProductRow[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("products")
      .select("id, name, slug, category, description, image_src, coffee_category, brews, brands(name, slug)")
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    rows.push(...((data ?? []) as CoffeeProductRow[]));
    if (!data || data.length < pageSize) break;
  }

  const uniqueProducts = new Map<
    string,
    { product: CoffeeProduct; priority: number }
  >();

  for (const row of rows) {
    const productBrand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
    const linkedToMarcafe =
      productBrand &&
      (normalizeCoffeeName(productBrand.slug) === "marcafe" ||
        normalizeCoffeeName(productBrand.name) === "marcafe");
    const legacyMarcafeCoffee =
      !productBrand &&
      row.category === "coffee" &&
      normalizeCoffeeName(`${row.name} ${row.slug} ${row.image_src ?? ""}`).includes(
        "marcafe"
      );

    if (!linkedToMarcafe && !legacyMarcafeCoffee) {
      continue;
    }

    const normalizedName = normalizeCoffeeName(`${row.slug} ${row.name}`);
    const knownProduct = coffeeProducts.find((item) => {
      const productName = normalizeCoffeeName(item.name);
      return normalizedName.includes(productName);
    });
    const coffeeCategory = row.coffee_category?.toLowerCase();
    const category =
      coffeeCategory === "pods" || coffeeCategory === "beans"
        ? coffeeCategory
        : knownProduct?.category ??
          (/pod|capsule|cialde|decaf/i.test(`${row.slug} ${row.name}`)
            ? "pods"
            : "beans");

    const product: CoffeeProduct = {
      id: row.id,
      slug: row.slug,
      name: row.name,
      brand: productBrand?.name ?? "Marcafé",
      category,
      detail: row.description?.trim() || knownProduct?.detail,
      brews: row.brews ?? knownProduct?.brews ?? [],
      src:
        row.image_src ||
        knownProduct?.src ||
        (category === "pods"
          ? "/images/marcafe-pods.png"
          : "/images/marcafe-roasted-beans.png"),
    };
    const key = `${category}:${canonicalCoffeeProductName(row.name)}`;
    const priority =
      Number(Boolean(row.coffee_category)) +
      Number(!normalizeCoffeeName(row.name).startsWith("marcafe"));
    const current = uniqueProducts.get(key);

    if (!current || priority > current.priority) {
      uniqueProducts.set(key, { product, priority });
    }
  }

  return [...uniqueProducts.values()]
    .map(({ product }) => product)
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function CoffeePage({
  category,
  brew,
}: {
  category?: string;
  brew?: string;
}) {
  const [sort, setSort] = useState<SortKey>("default");
  const [products, setProducts] = useState<CoffeeProduct[]>([]);
  const [categoryCards, setCategoryCards] =
    useState<CoffeePageCard[]>(defaultCoffeeCards);
  const [shopHeading, setShopHeading] = useState(coffeeCatalogCopy.shopHeading);
  const [shopCaption, setShopCaption] = useState(coffeeCatalogCopy.shopCaption);
  const [heroTemplate, setHeroTemplate] = useState(defaultMarcafeHeroTemplate);
  const [coffeeContentError, setCoffeeContentError] = useState(false);
  const [heroContentError, setHeroContentError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const activeCategory = category === "beans" || category === "pods" ? category : undefined;
  const activeShop = categoryCards.find((item) => item.slug === activeCategory);
  const tabCopy = activeCategory ? coffeeTabCopy[activeCategory] : undefined;

  useEffect(() => {
    let active = true;

    async function loadCoffeePageContent() {
      try {
        const supabase = createClient();
        const [settingsResult, cardsResult] = await Promise.all([
          supabase
            .from("marcafe_page_settings")
            .select("shop_heading, shop_caption")
            .eq("id", "coffee")
            .maybeSingle(),
          supabase
            .from("marcafe_page_cards")
            .select("id, slug, title, caption, image_src, image_alt, overlay, sort_order")
            .eq("enabled", true)
            .order("sort_order", { ascending: true })
            .order("slug", { ascending: true }),
        ]);

        if (settingsResult.error) throw settingsResult.error;
        if (cardsResult.error) throw cardsResult.error;
        if (!active) return;

        if (settingsResult.data) {
          setShopHeading(settingsResult.data.shop_heading);
          setShopCaption(settingsResult.data.shop_caption);
        }
        setCategoryCards((cardsResult.data ?? []) as CoffeePageCard[]);
        setCoffeeContentError(false);
      } catch (error) {
        console.error("Unable to load Marcafé page cards from the database.", error);
        if (active) setCoffeeContentError(true);
      }
    }

    void loadCoffeePageContent();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadHeroTemplate() {
      try {
        const { data, error } = await createClient()
          .from("marcafe_hero_templates")
          .select("*")
          .eq("is_active", true)
          .maybeSingle();

        if (error) throw error;
        if (!active) return;
        setHeroTemplate(
          data
            ? normalizeMarcafeHeroTemplate(
                data as Partial<MarcafeHeroTemplate>
              )
            : defaultMarcafeHeroTemplate
        );
        setHeroContentError(false);
      } catch (error) {
        console.error("Unable to load the active Marcafé hero template.", error);
        if (active) {
          setHeroTemplate(defaultMarcafeHeroTemplate);
          setHeroContentError(true);
        }
      }
    }

    void loadHeroTemplate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setIsLoading(true);
        setLoadError(false);
        const loadedProducts = await loadCoffeeProducts();
        if (active) setProducts(loadedProducts);
      } catch (error) {
        console.error("Unable to load Marcafé products from the products table.", error);
        if (active) setLoadError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const items = useMemo(() => {
    const next = products.filter((item) => {
      if (activeCategory && item.category !== activeCategory) return false;
      if (brew && !item.brews.some((value) => value === brew)) return false;
      return true;
    });

    if (sort === "az") {
      next.sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "za") {
      next.sort((a, b) => b.name.localeCompare(a.name));
    }
    return next;
  }, [activeCategory, brew, products, sort]);

  const title = tabCopy?.title ?? coffeeCatalogCopy.title;

  return (
    <main className="flex-1 overflow-hidden bg-[#fff6ee]">
      <CoffeeHeroBanner
        template={heroTemplate}
        title={title}
        description={tabCopy?.description ?? coffeeCatalogCopy.description}
        overlaySrc={activeShop?.image_src}
      />
      {heroContentError ? (
        <p role="status" className="mx-auto max-w-[1240px] px-5 pt-2 text-xs text-amber-800 md:px-8">
          Showing the default Coffee hero because saved template content is temporarily unavailable.
        </p>
      ) : null}

      <section className="relative mx-auto max-w-[1240px] px-5 md:px-8">
        <div className="animate-scale-in rounded-[28px] bg-[#fff9f2] px-4 py-8 shadow-[0_18px_40px_rgba(80,50,20,0.08)] ring-1 ring-[#eadfce] md:px-10 md:py-10 [animation-delay:140ms]">
          <h2 className="animate-fade-up text-center font-serif text-2xl font-bold text-[#d0122d] md:text-[1.85rem] [animation-delay:200ms]">
            {shopHeading}
          </h2>
          <p className="mt-2 animate-fade-up text-center text-sm text-zinc-500 [animation-delay:260ms]">
            {shopCaption}
          </p>

          {coffeeContentError ? (
            <p role="status" className="mt-3 text-center text-xs text-amber-800">
              Showing default Coffee page cards because saved content is temporarily unavailable.
            </p>
          ) : null}

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {categoryCards.map((item, index) => (
              <Link
                key={item.slug}
                href={activeCategory === item.slug ? "/coffee" : `/coffee?category=${item.slug}`}
                className="group relative min-h-[220px] animate-fade-up overflow-hidden rounded-2xl shadow-[0_12px_28px_rgba(80,50,20,0.12)] transition-transform duration-500 hover:-translate-y-1 md:min-h-[300px]"
                style={{ animationDelay: `${320 + index * 80}ms` }}
              >
                <Image
                  src={item.image_src}
                  alt={item.image_alt || item.title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div
                  className={cn(
                    "absolute inset-x-0 bottom-0 p-6 md:p-8",
                    item.overlay === "accent" ? "text-[#d0122d]" : "text-white"
                  )}
                >
                  <h3 className="text-3xl font-bold tracking-tight md:text-4xl">{item.title}</h3>
                  {item.caption ? (
                    <p className="mt-2 text-sm opacity-90">{item.caption}</p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 md:py-14">
        <div className="flex animate-fade-up flex-col gap-4 border-b border-[#eadfce] pb-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between [animation-delay:320ms]">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#2b2118] md:text-3xl">
              {tabCopy?.selection ?? "The collection"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {isLoading
                ? "Loading Marcafé products…"
                : `${items.length} ${items.length === 1 ? "coffee" : "coffees"}`}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <label htmlFor="coffee-sort" className="sr-only">
              Sort by
            </label>
            <div className="relative w-full sm:w-auto">
              <select
                id="coffee-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="h-9 w-full min-w-0 appearance-none rounded-full border border-[#eadfce] bg-white px-4 pr-9 text-sm text-zinc-600 outline-none focus:border-[#c4a882] sm:w-[170px]"
              >
                <option value="default">Featured</option>
                <option value="az">Name A–Z</option>
                <option value="za">Name Z–A</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-zinc-500" />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-8 flex min-h-[220px] items-center justify-center gap-2 rounded-2xl border border-[#eadfce] bg-white/70 text-sm text-zinc-500">
            <LoaderCircle className="size-4 animate-spin" />
            Loading products from the products table…
          </div>
        ) : loadError ? (
          <div className="mt-8 flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#eadfce] bg-white/70 text-center">
            <p className="text-sm text-zinc-500">
              Marcafé products could not be loaded from the products table.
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
        ) : items.length ? (
          <>
            <CatalogAd />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {items.map((item, index) => (
                <Link
                  key={item.id}
                  href={`/products/${encodeURIComponent(item.slug)}`}
                  aria-label={`View ${item.name} product details`}
                  className="block cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d0122d]"
                >
                  <CatalogProductCard
                    name={item.name}
                    src={item.src}
                    brand={item.brand}
                    detail={item.detail}
                    preload={index < 4}
                    index={index}
                    sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 45vw"
                  />
                </Link>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-12 text-sm text-zinc-400">
            No Marcafé products listed for this selection yet.
          </p>
        )}
      </section>
    </main>
  );
}
