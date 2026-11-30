import {
  defaultAboutPageContent,
  normalizeAboutPageContent,
  type AboutPageContent,
} from "@/lib/cms/about-page";

export const pageHeroOptions = [
  { slug: "about-us", label: "About Us" },
  { slug: "espresso-machines", label: "Espresso Machines" },
  { slug: "grinders", label: "Grinders" },
  { slug: "flavours", label: "Flavours" },
  { slug: "cleaning-solution", label: "Cleaning Solution" },
  { slug: "training", label: "Barista Training" },
  { slug: "services", label: "Services" },
  { slug: "news-events", label: "News & Events" },
] as const;

export type PageHeroSlug = (typeof pageHeroOptions)[number]["slug"];

export type PageHeroContent = {
  backgroundColor: string;
  backgroundImage: string;
  backgroundImageAlt: string;
  overlayColor: string;
  overlayOpacity: number;
  textColor: string;
  accentColor: string;
  canvasElements: AboutPageContent["hero"]["canvasElements"];
};

export type PageHeroTemplate = {
  id: string;
  page_slug: PageHeroSlug;
  name: string;
  content: PageHeroContent;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PageHeroTemplateDraft = Omit<
  PageHeroTemplate,
  "id" | "created_at" | "updated_at"
>;

const pageDefaults: Record<
  PageHeroSlug,
  { title: string; eyebrow: string; description: string; image: string; button: string; href: string }
> = {
  "about-us": {
    eyebrow: "ABOUT US",
    title: "Brewing Better Together",
    description:
      "Discover the people, purpose, and passion behind exceptional coffee experiences across the Philippines.",
    image: "/images/hero-beans.png",
    button: "Our Story",
    href: "#our-story",
  },
  "espresso-machines": {
    eyebrow: "ESPRESSO MACHINES",
    title: "Precision. Performance. Exceptional Coffee.",
    description:
      "Discover our premium range of espresso machines from world-renowned brands, designed for cafés, restaurants, and coffee businesses.",
    image: "/images/espresso-machines-hero-modern.png",
    button: "Explore Our Machines",
    href: "#machine-products",
  },
  grinders: {
    eyebrow: "COFFEE GRINDERS",
    title: "Perfect Coffee. Everywhere.",
    description:
      "Explore professional grinders built for consistent results at cafés, restaurants, offices, and home.",
    image: "/images/hero-grinder.png",
    button: "Shop Grinders",
    href: "#",
  },
  flavours: {
    eyebrow: "CATCHER GOURMET",
    title: "Add a Touch of Delight.",
    description:
      "Enhance your coffee creations with our premium range of syrups, sauces, and powdered mixes.",
    image: "/images/sauce-vanilla-cutout.png",
    button: "Explore Our Flavours",
    href: "#our-flavours",
  },
  "cleaning-solution": {
    eyebrow: "CARE & MAINTENANCE",
    title: "Puly Caff Cleaning Solutions",
    description:
      "Professional espresso and grinder cleaning products to keep every machine tasting clean and running smoothly.",
    image: "/images/machine-services-hero.jpg",
    button: "Explore Cleaning Solutions",
    href: "#cleaning-products",
  },
  training: {
    eyebrow: "BARISTA TRAINING",
    title: "Learn the Craft. Brew with Confidence.",
    description:
      "Enhance your skills, master the craft, and serve the perfect cup with hands-on barista training.",
    image: "/images/training-hero.png",
    button: "Explore Training Courses",
    href: "#courses",
  },
  services: {
    eyebrow: "SERVICE CENTER",
    title: "Your Partner in Every Brew.",
    description:
      "Comprehensive diagnostics, maintenance, repairs, and after-sales support for your coffee equipment.",
    image: "/images/services-banner.png",
    button: "Explore Our Services",
    href: "#services",
  },
  "news-events": {
    eyebrow: "PROKRATE INTERNATIONAL",
    title: "News & Events",
    description:
      "The latest stories, events, and updates from our coffee community.",
    image: "/images/news-events-hero.png",
    button: "Discover What's New",
    href: "#news",
  },
};

export function isPageHeroSlug(value: string): value is PageHeroSlug {
  return pageHeroOptions.some((page) => page.slug === value);
}

export function pageHeroLabel(slug: PageHeroSlug) {
  return pageHeroOptions.find((page) => page.slug === slug)?.label ?? slug;
}

function defaultLayers(slug: PageHeroSlug) {
  const defaults = pageDefaults[slug];
  return [
    {
      id: "eyebrow",
      type: "text" as const,
      content: defaults.eyebrow,
      x: 5,
      y: 12,
      width: 58,
      height: 10,
      fontSize: 13,
      color: "#b20f26",
      fontFamily: "sans" as const,
      fontWeight: "bold" as const,
      align: "left" as const,
      italic: false,
      rotation: 0,
      opacity: 100,
      visible: true,
    },
    {
      id: "title",
      type: "text" as const,
      content: defaults.title,
      x: 5,
      y: 25,
      width: 54,
      height: 28,
      fontSize: 48,
      color: "#30231e",
      fontFamily: "serif" as const,
      fontWeight: "bold" as const,
      align: "left" as const,
      italic: false,
      rotation: 0,
      opacity: 100,
      visible: true,
    },
    {
      id: "description",
      type: "text" as const,
      content: defaults.description,
      x: 5,
      y: 56,
      width: 47,
      height: 23,
      fontSize: 16,
      color: "#392d28",
      fontFamily: "sans" as const,
      fontWeight: "normal" as const,
      align: "left" as const,
      italic: false,
      rotation: 0,
      opacity: 100,
      visible: true,
    },
    {
      id: "button",
      type: "button" as const,
      content: defaults.button,
      href: defaults.href,
      x: 5,
      y: 83,
      width: 28,
      height: 13,
      color: "#ffffff",
      backgroundColor: "#d0122d",
      rotation: 0,
      opacity: 100,
      visible: true,
    },
  ];
}

export function defaultPageHeroContent(slug: PageHeroSlug): PageHeroContent {
  return {
    backgroundColor: "#fff1f3",
    backgroundImage: pageDefaults[slug].image,
    backgroundImageAlt: `${pageHeroLabel(slug)} page banner`,
    overlayColor: "#fff5f2",
    overlayOpacity: 55,
    textColor: "#30231e",
    accentColor: "#d0122d",
    canvasElements: defaultLayers(slug),
  };
}

export function normalizePageHeroContent(
  value: unknown,
  slug: PageHeroSlug
): PageHeroContent {
  const fallback = defaultPageHeroContent(slug);
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fallback;
  }
  const record = value as Record<string, unknown>;
  const normalized = normalizeAboutPageContent({
    ...defaultAboutPageContent,
    theme: {
      ...defaultAboutPageContent.theme,
      pageBackground: record.backgroundColor ?? fallback.backgroundColor,
      textColor: record.textColor ?? fallback.textColor,
      accentColor: record.accentColor ?? fallback.accentColor,
    },
    hero: {
      ...defaultAboutPageContent.hero,
      backgroundImage: record.backgroundImage ?? fallback.backgroundImage,
      backgroundImageAlt: record.backgroundImageAlt ?? fallback.backgroundImageAlt,
      overlayColor: record.overlayColor ?? fallback.overlayColor,
      overlayOpacity: record.overlayOpacity ?? fallback.overlayOpacity,
      canvasElements: record.canvasElements ?? fallback.canvasElements,
    },
  });
  return {
    backgroundColor: normalized.theme.pageBackground,
    backgroundImage: normalized.hero.backgroundImage,
    backgroundImageAlt: normalized.hero.backgroundImageAlt,
    overlayColor: normalized.hero.overlayColor,
    overlayOpacity: normalized.hero.overlayOpacity,
    textColor: normalized.theme.textColor,
    accentColor: normalized.theme.accentColor,
    canvasElements: normalized.hero.canvasElements,
  };
}

export function toAboutEditorContent(content: PageHeroContent): AboutPageContent {
  const normalized = normalizeAboutPageContent({
    ...defaultAboutPageContent,
    theme: {
      ...defaultAboutPageContent.theme,
      pageBackground: content.backgroundColor,
      textColor: content.textColor,
      accentColor: content.accentColor,
    },
    hero: {
      ...defaultAboutPageContent.hero,
      backgroundImage: content.backgroundImage,
      backgroundImageAlt: content.backgroundImageAlt,
      overlayColor: content.overlayColor,
      overlayOpacity: content.overlayOpacity,
      canvasElements: content.canvasElements,
    },
  });
  return normalized;
}

export function fromAboutEditorContent(
  content: AboutPageContent
): PageHeroContent {
  return {
    backgroundColor: content.theme.pageBackground,
    backgroundImage: content.hero.backgroundImage,
    backgroundImageAlt: content.hero.backgroundImageAlt,
    overlayColor: content.hero.overlayColor,
    overlayOpacity: content.hero.overlayOpacity,
    textColor: content.theme.textColor,
    accentColor: content.theme.accentColor,
    canvasElements: content.hero.canvasElements,
  };
}

export type PageHeroTemplateRow = Omit<
  PageHeroTemplate,
  "content" | "page_slug"
> & {
  content: unknown;
  page_slug: string;
};

export function normalizePageHeroTemplate(row: PageHeroTemplateRow): PageHeroTemplate {
  const pageSlug = isPageHeroSlug(row.page_slug) ? row.page_slug : "about-us";
  return {
    id: row.id,
    name: row.name,
    page_slug: pageSlug,
    content: normalizePageHeroContent(row.content, pageSlug),
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function pageHeroDraft(
  template: PageHeroTemplate
): PageHeroTemplateDraft {
  return {
    page_slug: template.page_slug,
    name: template.name,
    content: {
      ...template.content,
      canvasElements: template.content.canvasElements.map((layer) => ({ ...layer })),
    },
    is_active: false,
  };
}
