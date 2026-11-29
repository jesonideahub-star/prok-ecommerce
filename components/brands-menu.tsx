import { ArrowRight, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { NavigationMenuIcon } from "@/components/navigation-menu-icon";
import type { NavigationPopupContent } from "@/lib/navigation-menu-content";

export function BrandsMenu({
  content,
  onNavigate,
}: {
  content: NavigationPopupContent;
  onNavigate?: () => void;
}) {
  return (
    <div className="bg-[#FCE4E7] px-3 py-3 sm:px-5">
      <div className="mx-auto max-w-[2000px] overflow-hidden rounded-[30px] border border-[#f5b5c0] bg-[linear-gradient(115deg,#fffafa_0%,#fff5f6_46%,#FCE4E7_100%)] shadow-[0_18px_40px_rgba(215,25,45,.16)]">
        <div className="grid min-h-[330px] grid-cols-1 gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(270px,23%)_minmax(0,1fr)] lg:gap-0 lg:px-9 lg:py-7">
          <section className="relative z-10 rounded-[24px] border border-[#f9dadd] bg-white/70 p-5 sm:p-6 lg:mr-8">
            <h2 className="border-b border-[#e44352] pb-3 text-[18px] font-bold text-[#D7192D] sm:text-[20px]">
              {content.categoriesHeading}
            </h2>
            <ul className="mt-2">
              {content.categories.map((category, index) => {
                return (
                  <li key={`${category.href}-${index}`}>
                    <Link
                      href={category.href}
                      onClick={onNavigate}
                      className="group flex items-center gap-4 py-[9px] text-[16px] font-medium text-[#38363a] transition-colors hover:text-[#D7192D] sm:py-[10px] sm:text-[17px]"
                    >
                      <NavigationMenuIcon
                        name={category.icon}
                        className="size-7 shrink-0 text-[#ed1836]"
                      />
                      <span className="flex-1">{category.label}</span>
                      <ChevronRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="relative isolate flex min-h-[310px] items-center overflow-hidden rounded-[24px] bg-[linear-gradient(130deg,#fff9f5_0%,#ffe8e9_55%,#f8bfc7_100%)] lg:min-h-0">
            {content.heroImage ? (
              <Image
                src={content.heroImage}
                alt={content.heroImageAlt}
                fill
                sizes="(min-width: 1024px) 65vw, 100vw"
                className="absolute inset-0 -z-20 object-cover object-[57%_55%]"
              />
            ) : null}
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,248,246,.99)_0%,rgba(255,248,246,.96)_32%,rgba(255,238,238,.72)_52%,rgba(255,238,238,.06)_82%)]" />
            <div className="relative z-10 max-w-[460px] px-6 py-8 sm:px-8 lg:px-9">
              <h2 className="font-serif text-[52px] leading-[.9] font-bold tracking-tight whitespace-pre-line text-[#3b1c17] sm:text-[68px]">
                {content.heroTitle}
              </h2>
              <p className="mt-4 whitespace-pre-line text-[19px] leading-snug text-[#4c4a4e] sm:text-[22px]">
                {content.heroDescription}
              </p>
              <Link
                href={content.buttonHref}
                onClick={onNavigate}
                className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#c8102e] px-6 py-3 text-[16px] font-semibold text-white transition-colors hover:bg-[#a70d26] sm:text-[18px]"
              >
                {content.buttonLabel}
                <ArrowRight className="size-5" />
              </Link>
            </div>
          </section>
        </div>

        <section className="border-t border-[#f3b9c0] bg-white/70 px-5 pb-5 pt-4 sm:px-8 sm:pb-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <span className="h-px flex-1 bg-[#e6a14e]" />
            <h2 className="shrink-0 font-serif text-[18px] font-bold tracking-[0.04em] text-[#c8102e] sm:text-[22px]">
              {content.featuredHeading}
            </h2>
            <span className="h-px flex-1 bg-[#e6a14e]" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {content.featuredItems.map((brand, index) => (
              <Link
                key={`${brand.href}-${index}`}
                href={brand.href}
                onClick={onNavigate}
                aria-label={`View ${brand.name} products`}
                className="flex min-h-[86px] items-center justify-center rounded-[18px] border border-[#f9e1e4] bg-white/90 px-3 py-3 transition-all hover:-translate-y-1 hover:shadow-[0_10px_22px_rgba(215,25,45,.12)] sm:min-h-[96px]"
              >
                {brand.image ? (
                  <Image
                    src={brand.image}
                    alt={brand.alt}
                    width={300}
                    height={100}
                    sizes="(min-width: 1024px) 150px, (min-width: 640px) 22vw, 45vw"
                    className="max-h-[58px] w-full object-contain"
                  />
                ) : (
                  <span className="font-semibold text-[#2b2118]">{brand.name}</span>
                )}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}