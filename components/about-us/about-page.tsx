import Image from "@/components/media-image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Coffee,
  GraduationCap,
  Package,
  ShoppingBag,
  Utensils,
  Wrench,
} from "lucide-react";

import { SiteLogo } from "@/components/site-logo";
import { PageHeroTemplate } from "@/components/site/page-hero-template";
import type {
  AboutPageCanvasLayer,
  AboutPageContent,
} from "@/lib/cms/about-page";

const iconByName = {
  coffee: Coffee,
  wrench: Wrench,
  package: Package,
  utensils: Utensils,
  "shopping-bag": ShoppingBag,
  graduation: GraduationCap,
} as const;

function validHref(href: string) {
  return href.startsWith("/") && !href.startsWith("//") || /^https?:\/\//i.test(href) || href.startsWith("#");
}

function HeroLayer({ layer }: { layer: AboutPageCanvasLayer }) {
  if (!layer.visible) return null;
  const style = {
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    height: `${layer.height}%`,
    opacity: layer.opacity / 100,
    transform: `rotate(${layer.rotation}deg)`,
  };

  if (layer.type === "image") {
    return layer.src ? (
      <div className="absolute" style={style}>
        <Image
          src={layer.src}
          alt={layer.alt}
          fill
          sizes="(min-width: 1280px) 25vw, 40vw"
          className={layer.fit === "contain" ? "object-contain" : "object-cover"}
        />
      </div>
    ) : null;
  }

  if (layer.type === "button") {
    const button = (
      <span
        className="inline-flex h-full w-full items-center justify-center gap-2 rounded-full px-3 text-center text-xs font-semibold transition hover:brightness-90 sm:text-sm"
        style={{ color: layer.color, backgroundColor: layer.backgroundColor }}
      >
        {layer.content} <ArrowRight className="size-3.5 shrink-0" />
      </span>
    );
    return (
      <div className="absolute" style={style}>
        {validHref(layer.href) ? (
          /^https?:\/\//i.test(layer.href) ? (
            <a href={layer.href} target="_blank" rel="noreferrer" className="block h-full">
              {button}
            </a>
          ) : (
            <Link href={layer.href} className="block h-full">{button}</Link>
          )
        ) : button}
      </div>
    );
  }

  return (
    <div
      className="absolute flex items-center overflow-hidden whitespace-pre-wrap break-words leading-tight"
      style={{
        ...style,
        color: layer.color,
        fontSize: `clamp(10px, ${(layer.fontSize / 1280) * 100}cqw, ${layer.fontSize}px)`,
        fontFamily: layer.fontFamily === "serif" ? "Georgia, serif" : "inherit",
        fontWeight: layer.fontWeight,
        fontStyle: layer.italic ? "italic" : "normal",
        textAlign: layer.align,
        justifyContent:
          layer.align === "center"
            ? "center"
            : layer.align === "right"
              ? "flex-end"
              : "flex-start",
      }}
    >
      {layer.content}
    </div>
  );
}

export function AboutPage({ content }: { content: AboutPageContent }) {
  const { theme } = content;

  return (
    <main
      className="flex-1 overflow-hidden"
      style={{ backgroundColor: theme.pageBackground, color: theme.textColor }}
    >
      <PageHeroTemplate pageSlug="about-us" fallback={
      <section className="relative isolate min-h-[280px] overflow-hidden border-b sm:min-h-[340px]" style={{ borderColor: theme.lineColor }}>
        {content.hero.backgroundImage ? (
          <Image
            src={content.hero.backgroundImage}
            alt={content.hero.backgroundImageAlt}
            fill
            priority
            quality={100}
            className="object-cover object-[62%_52%]"
            sizes="100vw"
          />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: content.hero.overlayColor,
            opacity: content.hero.overlayOpacity / 100,
          }}
        />
        <div
          className="relative mx-auto min-h-[280px] max-w-[1280px] sm:min-h-[340px]"
          style={{ containerType: "inline-size" }}
        >
          {content.hero.canvasElements.map((layer) => (
            <HeroLayer key={layer.id} layer={layer} />
          ))}
        </div>
      </section>
      } />

      <section id="our-story" className="relative isolate px-4 py-3 sm:px-6 lg:px-8">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 50% 45%, ${theme.cardBackground}DD, transparent 70%)`,
          }}
        />
        <div className="relative mx-auto grid max-w-[1280px] gap-3 lg:grid-cols-[1.05fr_.72fr_1.38fr]">
          <article
            className="rounded-[20px] border p-4 shadow-[0_8px_24px_rgba(114,39,35,.06)] sm:p-5"
            style={{ borderColor: theme.lineColor, backgroundColor: theme.cardBackground }}
          >
            <SectionLabel color={theme.accentColor} lineColor={theme.lineColor}>
              {content.company.label}
            </SectionLabel>
            <h2 className="mt-2 font-serif text-[21px] leading-[1.05] font-bold">
              {content.company.title}
            </h2>
            <p className="mt-2 text-[12px] leading-[1.38] opacity-90">
              {content.company.body}
            </p>
          </article>

          <div className="relative min-h-[200px] overflow-hidden rounded-[20px] shadow-[0_8px_24px_rgba(114,39,35,.10)] lg:min-h-0">
            {content.company.image ? (
              <Image
                src={content.company.image}
                alt={content.company.imageAlt}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 25vw, 100vw"
              />
            ) : null}
          </div>

          <article
            className="rounded-[20px] border p-4 shadow-[0_8px_24px_rgba(114,39,35,.06)] sm:p-5"
            style={{ borderColor: theme.lineColor, backgroundColor: theme.cardBackground }}
          >
            <SectionLabel color={theme.accentColor} lineColor={theme.lineColor}>
              {content.essentials.label}
            </SectionLabel>
            <p className="mt-2 text-[12px] leading-[1.4] opacity-90">
              {content.essentials.description}
            </p>
            <div className="mt-4 grid grid-cols-5 divide-x divide-[#d5c7bf]">
              {content.essentials.items.map((item, index) => {
                const Icon =
                  iconByName[item.icon as keyof typeof iconByName] ?? Coffee;
                const href = validHref(item.href) ? item.href : "#";
                return (
                  <Link
                    key={`${item.label}-${index}`}
                    href={href}
                    className="flex min-w-0 flex-col items-center gap-1 px-1 text-center transition hover:opacity-70"
                    style={{ color: theme.accentColor }}
                  >
                    <span className="flex size-10 items-center justify-center rounded-full" style={{ backgroundColor: `${theme.accentColor}18` }}>
                      <Icon className="size-5" />
                    </span>
                    <span className="text-[10px] leading-[1.05]">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </article>

          <article
            className="rounded-[20px] border p-4 shadow-[0_8px_24px_rgba(114,39,35,.06)] sm:p-5"
            style={{ borderColor: theme.lineColor, backgroundColor: theme.cardBackground }}
          >
            <SectionLabel color={theme.accentColor} lineColor={theme.lineColor}>
              {content.mission.label}
            </SectionLabel>
            <ul className="mt-2 space-y-2">
              {content.mission.items.map((item, index) => (
                <li key={`${index}-${item}`} className="flex items-start gap-2 text-[11px] leading-[1.32]">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full" style={{ color: theme.accentColor, backgroundColor: `${theme.accentColor}14` }}>
                    <GraduationCap className="size-3" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>

          <div className="relative min-h-[200px] overflow-hidden rounded-[20px] shadow-[0_8px_24px_rgba(114,39,35,.10)] lg:min-h-0">
            {content.featureImage.src ? (
              <Image
                src={content.featureImage.src}
                alt={content.featureImage.alt}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 25vw, 100vw"
              />
            ) : null}
          </div>

          <article
            className="rounded-[20px] border p-4 shadow-[0_8px_24px_rgba(114,39,35,.06)] sm:p-5"
            style={{ borderColor: theme.lineColor, backgroundColor: theme.cardBackground }}
          >
            <SectionLabel color={theme.accentColor} lineColor={theme.lineColor}>
              {content.objectives.label}
            </SectionLabel>
            <ul className="mt-2 space-y-3">
              {content.objectives.items.map((item, index) => (
                <li key={`${index}-${item}`} className="flex items-start gap-2.5 text-[11px] leading-[1.35]">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full" style={{ color: theme.accentColor, backgroundColor: `${theme.accentColor}18` }}>
                    {index === 0 ? <Coffee className="size-4" /> : index === 1 ? <ArrowRight className="size-4" /> : <ShoppingBag className="size-4" />}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section
        className="relative isolate overflow-hidden border-t"
        style={{
          borderColor: theme.lineColor,
          background: `linear-gradient(100deg, ${theme.pageBackground}, ${theme.cardBackground} 47%, ${theme.pageBackground})`,
        }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-5"
          style={{
            background: `linear-gradient(176deg, transparent 38%, ${theme.accentColor} 40%, ${theme.lineColor} 45%, transparent 47%)`,
          }}
        />
        <div className="relative mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-5 py-4 sm:flex-row sm:px-8">
          {content.footer.logoImage ? (
            <SiteLogo
              imageSrc={content.footer.logoImage}
              imageAlt={content.footer.logoImageAlt}
              className="[&_img]:h-10 sm:[&_img]:h-11"
            />
          ) : null}
          <p className="font-serif text-lg italic sm:text-xl" style={{ color: theme.accentColor }}>
            {content.footer.statement}
          </p>
          <p className="text-[9px] font-semibold tracking-[0.18em] uppercase" style={{ color: theme.accentColor }}>
            {content.footer.tagline}
          </p>
        </div>
      </section>
    </main>
  );
}

function SectionLabel({
  children,
  color,
  lineColor,
}: {
  children: ReactNode;
  color: string;
  lineColor: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="shrink-0 rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.08em] uppercase"
        style={{ color, backgroundColor: `${color}1A` }}
      >
        {children}
      </span>
      <span className="h-px flex-1" style={{ backgroundColor: lineColor }} />
    </div>
  );
}
