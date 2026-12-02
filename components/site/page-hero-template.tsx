"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Image from "@/components/media-image";
import { createClient } from "@/lib/supabase/client";
import type { AboutPageTextLayer } from "@/lib/cms/about-page";
import {
  normalizePageHeroContent,
  type PageHeroContent,
  type PageHeroSlug,
} from "@/lib/cms/page-hero";

const builtInFallbackTemplateNames: Partial<Record<PageHeroSlug, string>> = {
  services: "Default Services Hero",
  "espresso-machines": "Default Espresso Machines Hero",
  grinders: "Default Grinders Hero",
};

function validDestination(value: string) {
  return (
    value.startsWith("/") && !value.startsWith("//")
  ) || /^https?:\/\//i.test(value) || value.startsWith("#");
}

function HeroLayer({
  layer,
  pageSlug,
}: {
  layer: PageHeroContent["canvasElements"][number];
  pageSlug: PageHeroSlug;
}) {
  if (!layer.visible) return null;
  const enlargeFlavourImage = pageSlug === "flavours" && layer.type === "image";
  const position = {
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    height: `${layer.height}%`,
    opacity: layer.opacity / 100,
    transform: `rotate(${layer.rotation}deg)${
      enlargeFlavourImage ? " scale(1.12)" : ""
    }`,
    transformOrigin: enlargeFlavourImage ? "center bottom" : undefined,
  };

  if (layer.type === "image") {
    return layer.src ? (
      <div className="absolute" style={position}>
        <Image
          src={layer.src}
          alt={layer.alt}
          fill
          quality={pageSlug === "flavours" ? 100 : undefined}
          sizes={
            pageSlug === "flavours"
              ? `(min-width: 1440px) ${Math.round(layer.width * 14.4)}px, ${layer.width}vw`
              : "(min-width: 1280px) 25vw, 40vw"
          }
          className={
            pageSlug === "flavours" || layer.fit === "contain"
              ? "object-contain object-bottom"
              : "object-cover"
          }
        />
      </div>
    ) : null;
  }

  if (layer.type === "button") {
    const button = (
      <span
        className="flex h-full w-full items-center justify-center gap-2 rounded-full px-3 text-center text-xs font-semibold shadow-md transition hover:brightness-90 sm:text-sm"
        style={{ color: layer.color, backgroundColor: layer.backgroundColor }}
      >
        {layer.content}
        <ArrowRight className="size-4 shrink-0" />
      </span>
    );
    return (
      <div className="absolute" style={position}>
        {validDestination(layer.href) ? (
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
        ...position,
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

export function PageHeroTemplate({
  pageSlug,
  fallback,
}: {
  pageSlug: PageHeroSlug;
  fallback: ReactNode;
}) {
  const [content, setContent] = useState<PageHeroContent | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data, error } = await createClient()
          .from("page_hero_templates")
          .select("name, content")
          .eq("page_slug", pageSlug)
          .eq("is_active", true)
          .maybeSingle();
        if (error) throw error;
        const usesBuiltInFallback =
          pageSlug in builtInFallbackTemplateNames &&
          data?.name === builtInFallbackTemplateNames[pageSlug];
        if (
          active &&
          data?.content &&
          !usesBuiltInFallback
        ) {
          setContent(normalizePageHeroContent(data.content, pageSlug));
        }
      } catch (error) {
        console.error(`Unable to load the ${pageSlug} page hero template.`, error);
      } finally {
        if (active) setLoaded(true);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [pageSlug]);

  if (!loaded || !content) return fallback;

  const heroContent = content;
  const textLayers = heroContent.canvasElements.filter(
    (layer): layer is AboutPageTextLayer =>
      layer.type === "text" && layer.visible
  );
  const title =
    textLayers.find((layer) => layer.id === "title")?.content ??
    textLayers[0]?.content ??
    pageSlug.replaceAll("-", " ");
  const isFlavours = pageSlug === "flavours";

  return (
    <section
      aria-label={`${pageSlug.replaceAll("-", " ")} hero`}
      className={
        pageSlug === "services"
          ? "relative isolate min-h-[230px] overflow-hidden border-y sm:min-h-[250px]"
          : isFlavours
            ? "relative isolate h-[clamp(240px,17vw,340px)] min-h-[240px] overflow-hidden border-y"
            : "relative isolate h-[clamp(240px,15vw,300px)] min-h-[240px] overflow-hidden border-y"
      }
      style={{
        backgroundColor: heroContent.backgroundColor,
        borderColor: `${heroContent.accentColor}55`,
        containerType: "inline-size",
      }}
    >
      {heroContent.backgroundImage ? (
        <div className={`absolute inset-y-0 right-0 ${isFlavours ? "w-[68%]" : "w-[64%]"}`}>
          <Image
            src={heroContent.backgroundImage}
            alt={heroContent.backgroundImageAlt}
            fill
            priority
            quality={isFlavours ? 100 : undefined}
            sizes={isFlavours ? "68vw" : "(min-width: 1440px) 922px, 64vw"}
            className={
              isFlavours
                ? "object-contain object-right-bottom"
                : "object-cover object-center"
            }
          />
        </div>
      ) : null}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(90deg, ${heroContent.backgroundColor} 0%, ${heroContent.backgroundColor} 40%, ${heroContent.overlayColor} 62%, transparent 100%)`,
          opacity: heroContent.overlayOpacity / 100,
        }}
      />
      <h1 className="sr-only">{title}</h1>
      <div className="absolute inset-y-0 left-1/2 w-full max-w-[1440px] -translate-x-1/2">
        {heroContent.canvasElements.map((layer, index) => (
          <div key={layer.id} className="absolute inset-0" style={{ zIndex: index + 1 }}>
            <HeroLayer layer={layer} pageSlug={pageSlug} />
          </div>
        ))}
      </div>
    </section>
  );
}
