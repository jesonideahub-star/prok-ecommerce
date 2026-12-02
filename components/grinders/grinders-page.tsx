"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "@/components/media-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  List,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";

import { CatalogAd } from "@/components/ads/catalog-ad";
import {
  brandSlug,
  grinderShopUses,
  grinderUseLabels,
  grinders as grinderCatalog,
} from "@/lib/site";
import {
  grinderDetail,
  grinderProductSlug,
  loadGrinders,
  type GrinderProduct,
} from "@/lib/grinders";
import { cn } from "@/lib/utils";
import { PageHeroTemplate } from "@/components/site/page-hero-template";

type SortKey = "default" | "az" | "za";
type SeriesKey = "default" | "mignon" | "commercial";
type GrinderType = "on-demand" | "traditional" | "automatic";

const grinderTypes: { label: string; value: GrinderType }[] = [
  { label: "On-Demand", value: "on-demand" },
  { label: "Traditional", value: "traditional" },
  { label: "Automatic", value: "automatic" },
];

const featuredGrinders = grinderCatalog.slice(0, 5);

function hrefForUse(slug: string) {
  return `/grinders?use=${slug}`;
}

export function GrindersPage({
  use,
  series,
  brand,
}: {
  use?: string;
  series?: string;
  brand?: string;
}) {
  const [sort, setSort] = useState<SortKey>("default");
  const [selectedBrands, setSelectedBrands] = useState<string[] | null>(null);
  const [selectedTypes, setSelectedTypes] = useState<GrinderType[]>([]);
  const [listView, setListView] = useState(false);
  const seriesSort: SeriesKey =
    series === "mignon" || series === "commercial" ? series : "default";
  const [grinderProducts, setGrinderProducts] = useState<GrinderProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setIsLoading(true);
        setLoadError(false);
        const products = await loadGrinders();
        if (active) setGrinderProducts(products);
      } catch (error) {
        console.error("Unable to load grinder products from the catalog.", error);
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

  const useLabel = use ? grinderUseLabels[use] : undefined;
  const brandFilters = useMemo(
    () =>
      [...new Set(grinderProducts.map((item) => item.brand))]
        .sort((a, b) => a.localeCompare(b))
        .map((label) => ({ label, slug: brandSlug(label) })),
    [grinderProducts]
  );
  const activeBrands = useMemo(
    () => selectedBrands ?? (brand ? [brand] : []),
    [brand, selectedBrands]
  );

  const items = useMemo(() => {
    const next = grinderProducts.filter((item) => {
      if (use && !item.uses.some((value) => value === use)) {
        return false;
      }
      if (seriesSort !== "default" && item.series !== seriesSort) {
        return false;
      }
      if (activeBrands.length && !activeBrands.includes(brandSlug(item.brand))) {
        return false;
      }
      if (selectedTypes.length && !selectedTypes.includes(item.type)) {
        return false;
      }
      return true;
    });

    if (sort === "az") {
      next.sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "za") {
      next.sort((a, b) => b.name.localeCompare(a.name));
    }
    return next;
  }, [activeBrands, grinderProducts, selectedTypes, seriesSort, sort, use]);
  function toggleValue<T extends string>(
    values: T[],
    value: T,
    setValues: (next: T[]) => void
  ) {
    setValues(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value]
    );
  }

  return (
    <main className="flex-1 bg-[#fff6f7] text-[#292226]">
      <PageHeroTemplate pageSlug="grinders" fallback={
        <section className="relative isolate min-h-[280px] overflow-hidden border-y border-[#f5b5c0] bg-[linear-gradient(108deg,#fff7f8_0%,#ffe4e9_53%,#f8bcc8_100%)] sm:min-h-[340px]">
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -left-[10%] top-[-310px] size-[610px] rounded-full border-[26px] border-white/60" />
            <div className="absolute left-[27%] top-[-340px] size-[670px] rounded-full border-[22px] border-[#f5a1b0]/30" />
            <div className="absolute right-[-8%] bottom-[-290px] size-[580px] rounded-full border-[30px] border-white/60" />
            <div className="absolute inset-x-0 bottom-0 h-12 bg-[linear-gradient(174deg,transparent_0_30%,rgba(228,24,52,.16)_31%_43%,transparent_44%)]" />
          </div>
          <div className="relative mx-auto flex min-h-[280px] max-w-[1440px] items-center px-5 py-5 sm:min-h-[340px] sm:px-8">
            <div className="relative z-10 max-w-[58%] sm:max-w-[48%]">
              <p className="text-[10px] font-bold tracking-[0.16em] text-[#dc182e] uppercase sm:text-[12px]">
                Coffee Grinders
              </p>
              <h1 className="mt-1 font-serif text-[32px] leading-[.98] font-bold text-[#4c2228] sm:text-[48px]">
                Grinders.
              </h1>
              <p className="mt-1 font-serif text-[18px] leading-tight font-bold text-[#df1832] italic sm:text-[27px]">
                Perfect Coffee. Everywhere.
              </p>
              <p className="mt-2 max-w-[370px] text-[10px] leading-snug text-[#4d4144] sm:text-[12px]">
                Explore professional grinders built for consistent results at cafés, restaurants, offices, and home.
              </p>
              <a
                href="#grinder-products"
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#e50925] px-4 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-[#bd1024] sm:text-[11px]"
              >
                Explore Our Grinders
                <ArrowRight className="size-3" />
              </a>
            </div>
            <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[55%] items-end justify-center gap-[1%] overflow-hidden sm:flex md:w-[53%]">
              {featuredGrinders.map((item, index) => (
                <span
                  key={item.src}
                  className="relative h-[78%] min-w-0 flex-1 sm:h-[90%]"
                  style={{ transform: `translateY(${index % 2 ? 3 : 0}px)` }}
                >
                  <Image
                    src={item.src}
                    alt={`${item.name} grinder`}
                    fill
                    quality={100}
                    sizes="(min-width: 768px) 10vw, 14vw"
                    className="object-contain object-bottom drop-shadow-[0_8px_8px_rgba(74,27,30,.14)]"
                  />
                </span>
              ))}
            </div>
          </div>
        </section>
      } />

      <section id="grinder-uses" className="mx-auto max-w-[1440px] px-4 pt-2 sm:px-6">
        <div className="flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-[#f3a5b0]" />
          <h2 className="font-serif text-[20px] font-bold text-[#4c2228] sm:text-[24px]">
            Shop Grinders
          </h2>
          <span className="h-px flex-1 bg-[#f3a5b0]" />
        </div>
        <div className="mx-auto mt-2 flex max-w-[1120px] flex-wrap justify-center gap-3 sm:gap-8">
          {grinderShopUses.map((item) => {
            const active = use === item.slug;
            return (
              <Link
                key={item.slug}
                href={active ? "/grinders" : hrefForUse(item.slug)}
                aria-current={active ? "page" : undefined}
                className="group flex w-[92px] min-w-0 flex-col items-center gap-2 py-2 sm:w-[132px] sm:gap-3 lg:w-[160px]"
              >
                <span
                  className={cn(
                    "relative size-[92px] overflow-hidden rounded-full border border-[#dedede] bg-white shadow-[0_3px_10px_rgba(81,31,37,.12)] transition-transform group-hover:scale-105 sm:size-[132px] lg:size-[160px]",
                    active && "ring-2 ring-[#b34d20] ring-offset-2"
                  )}
                >
                  <Image
                    src={item.src}
                    alt={item.label}
                    fill
                    sizes="(min-width: 1024px) 160px, (min-width: 640px) 132px, 92px"
                    className="object-cover"
                  />
                </span>
                <span className="text-[16px] font-semibold text-[#ad4c20] sm:text-[20px]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="grinder-products" className="mx-auto max-w-[1440px] px-3 pb-3 pt-1 sm:px-5">
        <div className="grid gap-2 lg:grid-cols-[152px_minmax(0,1fr)]">
          <aside className="h-fit rounded-[12px] border border-[#f3cbd1] bg-[linear-gradient(145deg,#fff0f2,#ffe6ea)] p-3 shadow-[0_4px_12px_rgba(112,29,42,.05)]">
            <h2 className="text-[12px] font-bold text-[#4c3035]">
              Filter Products
            </h2>
            <div className="my-2 h-px bg-[#e7a9b4]" />
            <fieldset>
              <legend className="mb-1.5 text-[11px] font-bold text-[#4c3035]">
                Brand
              </legend>
              <div className="space-y-1">
                {brandFilters.map((item) => (
                  <label
                    key={item.slug}
                    className="flex cursor-pointer items-center gap-2 text-[11px] text-[#645b60]"
                  >
                    <input
                      type="checkbox"
                      checked={activeBrands.includes(item.slug)}
                      onChange={() =>
                        toggleValue(
                          activeBrands,
                          item.slug,
                          (next) => {
                            setSelectedBrands(next);
                          }
                        )
                      }
                      className="size-3.5 accent-[#e50925]"
                    />
                    {item.label.replace(" 1920", "")}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="my-2 h-px bg-[#e7a9b4]" />
            <fieldset>
              <legend className="mb-1.5 text-[11px] font-bold text-[#4c3035]">
                Type
              </legend>
              <div className="space-y-1">
                {grinderTypes.map((item) => (
                  <label
                    key={item.value}
                    className="flex cursor-pointer items-center gap-2 text-[11px] text-[#645b60]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTypes.includes(item.value)}
                      onChange={() =>
                        toggleValue(selectedTypes, item.value, (next) => {
                          setSelectedTypes(next);
                        })
                      }
                      className="size-3.5 accent-[#e50925]"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              onClick={() => {
                setSelectedBrands([]);
                setSelectedTypes([]);
                setSort("default");
                router.push("/grinders");
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#e50925] px-2 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-[#bd1024]"
            >
              <RotateCcw className="size-3" />
              Reset Filters
            </button>
          </aside>

          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-[10px] text-[#51484b] sm:text-[11px]">
                {isLoading
                  ? "Loading grinders…"
                  : items.length
                    ? `Showing all ${items.length} results`
                    : "Showing 0 results"}
                {useLabel ? ` · ${useLabel}` : ""}
              </p>
              <div className="flex items-center gap-1.5">
                <label htmlFor="grinder-sort" className="text-[10px] text-[#51484b]">
                  Sort by:
                </label>
                <div className="relative">
                  <select
                    id="grinder-sort"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value as SortKey);
                    }}
                    className="h-7 w-[90px] appearance-none rounded-full border border-[#ead4d8] bg-white px-2.5 pr-6 text-[10px] text-[#383135] outline-none focus:border-[#dc263e] sm:w-[108px]"
                  >
                    <option value="default">Default</option>
                    <option value="az">Name A–Z</option>
                    <option value="za">Name Z–A</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3 -translate-y-1/2 text-[#645b60]" />
                </div>
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={!listView}
                  onClick={() => setListView(false)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md border",
                    !listView
                      ? "border-[#e50925] bg-[#e50925] text-white"
                      : "border-[#f0cbd2] bg-white text-[#d7192d]"
                  )}
                >
                  <LayoutGrid className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={listView}
                  onClick={() => setListView(true)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md border",
                    listView
                      ? "border-[#e50925] bg-[#e50925] text-white"
                      : "border-[#f0cbd2] bg-white text-[#d7192d]"
                  )}
                >
                  <List className="size-3.5" />
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="flex min-h-[170px] items-center justify-center gap-2 rounded-xl border border-[#f3cbd1] bg-white/70 text-sm text-zinc-500">
                <LoaderCircle className="size-4 animate-spin" />
                Loading grinders from the product library…
              </div>
            ) : loadError ? (
              <div className="flex min-h-[170px] flex-col items-center justify-center gap-3 rounded-xl border border-[#f3cbd1] bg-white/70 text-center">
                <p className="text-sm text-zinc-500">
                  Grinders could not be loaded from the product library.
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
                <div
                  className={cn(
                    "grid gap-1.5 sm:gap-2",
                    listView
                      ? "grid-cols-1"
                      : "grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
                  )}
                >
                  {items.map((item, index) => (
                    <Link
                      key={item.src}
                      href={`/products/${grinderProductSlug(item)}`}
                      aria-label={`View ${item.name} product details`}
                      className={cn(
                        "group overflow-hidden rounded-[11px] border border-[#f5d9de] bg-white/90 shadow-[0_2px_8px_rgba(94,35,43,.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_7px_16px_rgba(94,35,43,.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e50925]",
                        listView ? "flex min-h-[105px] flex-row" : "flex min-h-[150px] flex-col"
                      )}
                    >
                      <div
                        className={cn(
                          "relative bg-white",
                          listView ? "h-[105px] w-[100px] shrink-0" : "h-[82px] shrink-0 sm:h-[94px]"
                        )}
                      >
                        <Image
                          src={item.src}
                          alt={item.name}
                          fill
                          preload={index < 2}
                          sizes={listView ? "100px" : "(min-width: 1280px) 17vw, 45vw"}
                          className="object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="relative flex min-w-0 flex-1 flex-col items-center px-2 pb-1.5 text-center">
                        <p className="line-clamp-1 text-[9px] leading-tight font-semibold text-[#242024] sm:text-[10px]">
                          {item.brand.replace(" 1920", "")}
                        </p>
                        <h3 className="line-clamp-1 text-[10px] leading-tight font-semibold text-[#242024] sm:text-[11px]">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-[8px] text-[#70676b]">
                          {grinderDetail(item)}
                        </p>
                        <span className="mt-auto inline-flex items-center justify-center gap-1 rounded-full bg-[#e50925] px-2.5 py-1 text-[9px] font-semibold text-white transition-colors group-hover:bg-[#bd1024]">
                          View Details
                          <ArrowRight className="size-2.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <p className="flex min-h-[170px] items-center justify-center rounded-xl border border-[#f3cbd1] bg-white/70 text-sm text-zinc-500">
                No grinders listed for this selection yet.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden border-b border-[#f2c5cd] bg-[linear-gradient(108deg,#ffedf0_0%,#fff7f8_43%,#ffdfe5_100%)]">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-20 bottom-[-190px] size-[400px] rounded-full border-[30px] border-[#ec4660]/20" />
          <div className="absolute right-[-60px] top-[-230px] size-[430px] rounded-full border-[26px] border-white/75" />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-[linear-gradient(170deg,transparent_0_35%,rgba(230,23,56,.14)_36%_55%,transparent_56%)]" />
        </div>
        <div className="mx-auto flex max-w-[1180px] flex-col items-center gap-4 px-5 py-5 text-center sm:flex-row sm:justify-center sm:gap-8 sm:py-4">
          <div className="flex h-[90px] w-[130px] shrink-0 items-center justify-center sm:h-[110px] sm:w-[170px]">
            <Image
              src="/images/brand-eureka-official.png"
              alt="Eureka 1920"
              width={782}
              height={768}
              sizes="170px"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="hidden h-[88px] w-px bg-[#e44352] sm:block" />
          <div className="min-w-0">
            <h2 className="font-serif text-[20px] leading-tight font-bold text-[#501b21] sm:text-[22px]">
              Choose the Best. Grind with Eureka.
            </h2>
            <p className="mt-1 text-[12px] text-[#453c3f] sm:text-[13px]">
              Italian excellence in every cup.
            </p>
            <Link
              href="/grinders?brand=eureka-1920"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#e50925] px-5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#bd1024]"
            >
              Discover More
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
