export type AboutPageCanvasBase = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
};

export type AboutPageTextLayer = AboutPageCanvasBase & {
  type: "text";
  content: string;
  fontSize: number;
  color: string;
  fontFamily: "serif" | "sans";
  fontWeight: "normal" | "bold";
  align: "left" | "center" | "right";
  italic: boolean;
};

export type AboutPageButtonLayer = AboutPageCanvasBase & {
  type: "button";
  content: string;
  href: string;
  color: string;
  backgroundColor: string;
};

export type AboutPageImageLayer = AboutPageCanvasBase & {
  type: "image";
  src: string;
  alt: string;
  fit: "cover" | "contain";
};

export type AboutPageCanvasLayer =
  | AboutPageTextLayer
  | AboutPageButtonLayer
  | AboutPageImageLayer;

export type AboutPageContent = {
  theme: {
    pageBackground: string;
    textColor: string;
    accentColor: string;
    cardBackground: string;
    lineColor: string;
  };
  hero: {
    backgroundImage: string;
    backgroundImageAlt: string;
    overlayColor: string;
    overlayOpacity: number;
    canvasElements: AboutPageCanvasLayer[];
  };
  company: {
    label: string;
    title: string;
    body: string;
    image: string;
    imageAlt: string;
  };
  essentials: {
    label: string;
    description: string;
    items: { label: string; href: string; icon: string }[];
  };
  mission: { label: string; items: string[] };
  objectives: { label: string; items: string[] };
  featureImage: { src: string; alt: string };
  footer: {
    logoImage: string;
    logoImageAlt: string;
    statement: string;
    tagline: string;
  };
};

export type AboutPageTemplate = {
  id: string;
  name: string;
  content: AboutPageContent;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AboutPageTemplateDraft = Omit<
  AboutPageTemplate,
  "id" | "created_at" | "updated_at"
>;

const defaultCompanyDescription =
  "Prokrate International Trading Corporation is committed to providing exceptional coffee experiences by offering comprehensive solutions for coffee aficionados and businesses. With an unparalleled selection of high-quality coffee machines, grinders, specialty beans, flavorful gourmet sauces, and state-of-the-art barista tools, We cater to the diverse needs of our clientele.";
const defaultMission = [
  "Intends to become a recognized distributor of specialty beverages and beverage-related supplies and services to coffee houses and espresso stands throughout Mindanao and will cover the whole Philippines in the next two years.",
  "Prokrate plans to develop strong relationships with key customers so we will be viewed as indispensable partners, rather than just another supplier. We will work closely with each customer to recommend product assortment unique for their retail base, appropriate stocking levels, pricing as well as promotional ideas and material to increase sales.",
  "Prokrate will seek out and work with the manufacturers we represent to deliver the most innovative and exciting products possible to the customers we serve. We are not only selling product, we are selling service.",
];
const defaultObjectives = [
  "Implement a rewards and referral program to retain at least 80% of existing customers and increase repeat purchases by 25% within the next 12 months.",
  "Introduce new beverage/machine products and expand brand presence through partnerships with at least 50 new cafés, restaurants, and resellers nationwide.",
  "Launch a franchise or dealership model, targeting the opening of 10 new partner branches in key cities across the Philippines within the next two years.",
];

const defaultCanvasElements: AboutPageCanvasLayer[] = [
  {
    id: "eyebrow",
    type: "text",
    content: "ABOUT US",
    x: 5,
    y: 13,
    width: 52,
    height: 10,
    fontSize: 13,
    color: "#b20f26",
    fontFamily: "sans",
    fontWeight: "bold",
    align: "left",
    italic: false,
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "title",
    type: "text",
    content: "Brewing Better",
    x: 5,
    y: 22,
    width: 60,
    height: 25,
    fontSize: 46,
    color: "#30231e",
    fontFamily: "serif",
    fontWeight: "bold",
    align: "left",
    italic: false,
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "title-emphasis",
    type: "text",
    content: "Together",
    x: 5,
    y: 43,
    width: 60,
    height: 25,
    fontSize: 52,
    color: "#d0122d",
    fontFamily: "serif",
    fontWeight: "bold",
    align: "left",
    italic: true,
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "description",
    type: "text",
    content:
      "At Prokrate Trading Corporation, we’re passionate about coffee and committed to bringing the world’s finest brands and solutions to cafés, restaurants, and coffee lovers across the Philippines.",
    x: 5,
    y: 68,
    width: 56,
    height: 18,
    fontSize: 13,
    color: "#392d28",
    fontFamily: "sans",
    fontWeight: "normal",
    align: "left",
    italic: false,
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "story-button",
    type: "button",
    content: "Our Story",
    href: "#our-story",
    x: 5,
    y: 86,
    width: 22,
    height: 14,
    color: "#ffffff",
    backgroundColor: "#d0122d",
    rotation: 0,
    opacity: 100,
    visible: true,
  },
];

export const defaultAboutPageContent: AboutPageContent = {
  theme: {
    pageBackground: "#fff7ef",
    textColor: "#30231e",
    accentColor: "#d0122d",
    cardBackground: "#ffffff",
    lineColor: "#e6a1a0",
  },
  hero: {
    backgroundImage: "/images/hero-beans.png",
    backgroundImageAlt: "Freshly brewed coffee and roasted coffee beans",
    overlayColor: "#fff5f2",
    overlayOpacity: 84,
    canvasElements: defaultCanvasElements,
  },
  company: {
    label: "About Our Company",
    title: "Prokrate International Trading Corporation",
    body: defaultCompanyDescription,
    image: "/images/hero-slayer-barista.png",
    imageAlt: "Barista preparing coffee at a cafe",
  },
  essentials: {
    label: "Your Coffee Essentials in One Stop",
    description: defaultCompanyDescription,
    items: [
      { label: "Coffee Machines", icon: "coffee", href: "/espresso-machines" },
      { label: "Grinders", icon: "wrench", href: "/grinders" },
      { label: "Specialty Beans", icon: "package", href: "/coffee" },
      { label: "Gourmet Sauces", icon: "utensils", href: "/flavours" },
      { label: "Barista Tools", icon: "shopping-bag", href: "/training" },
    ],
  },
  mission: { label: "Our Mission", items: [...defaultMission] },
  objectives: { label: "Our Objectives", items: [...defaultObjectives] },
  featureImage: {
    src: "/images/about-latte.png",
    alt: "Latte art in a freshly poured coffee",
  },
  footer: {
    logoImage: "/images/prokrate-international-logo.png",
    logoImageAlt: "Prokrate International Trading Corporation",
    statement: "Exceptional Coffee Experiences. Anytime. Anywhere.",
    tagline: "Good coffee. Greater possibilities.",
  },
};

export function safeAboutColor(value: string, fallback: string) {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? Math.max(min, Math.min(max, parsed))
    : fallback;
}

function stringList(value: unknown, fallback: string[]) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : fallback;
}

function normalizeCanvasLayer(
  value: unknown,
  index: number
): AboutPageCanvasLayer | null {
  if (!isRecord(value)) return null;
  const type = value.type;
  if (type !== "text" && type !== "image" && type !== "button") return null;

  const x = numberValue(value.x, 0, 0, 99);
  const y = numberValue(value.y, 0, 0, 99);
  const base: AboutPageCanvasBase = {
    id: stringValue(value.id, `layer-${index}`),
    x,
    y,
    width: numberValue(value.width, 20, 1, 100 - x),
    height: numberValue(value.height, 15, 1, 100 - y),
    rotation: numberValue(value.rotation, 0, -180, 180),
    opacity: numberValue(value.opacity, 100, 0, 100),
    visible: typeof value.visible === "boolean" ? value.visible : true,
  };

  if (type === "image") {
    return {
      ...base,
      type,
      src: stringValue(value.src, ""),
      alt: stringValue(value.alt, ""),
      fit: value.fit === "contain" ? "contain" : "cover",
    };
  }

  if (type === "button") {
    return {
      ...base,
      type,
      content: stringValue(value.content, ""),
      href: stringValue(value.href, ""),
      color: safeAboutColor(stringValue(value.color, "#ffffff"), "#ffffff"),
      backgroundColor: safeAboutColor(
        stringValue(value.backgroundColor, "#d0122d"),
        "#d0122d"
      ),
    };
  }

  return {
    ...base,
    type,
    content: stringValue(value.content, ""),
    fontSize: numberValue(value.fontSize, 24, 8, 160),
    color: safeAboutColor(stringValue(value.color, "#30231e"), "#30231e"),
    fontFamily: value.fontFamily === "serif" ? "serif" : "sans",
    fontWeight: value.fontWeight === "bold" ? "bold" : "normal",
    align:
      value.align === "center" || value.align === "right" ? value.align : "left",
    italic: value.italic === true,
  };
}

export function normalizeAboutPageContent(value: unknown): AboutPageContent {
  if (!isRecord(value)) return defaultAboutPageContent;
  const theme = isRecord(value.theme) ? value.theme : {};
  const hero = isRecord(value.hero) ? value.hero : {};
  const company = isRecord(value.company) ? value.company : {};
  const essentials = isRecord(value.essentials) ? value.essentials : {};
  const mission = isRecord(value.mission) ? value.mission : {};
  const objectives = isRecord(value.objectives) ? value.objectives : {};
  const featureImage = isRecord(value.featureImage) ? value.featureImage : {};
  const footer = isRecord(value.footer) ? value.footer : {};
  const defaultContent = defaultAboutPageContent;

  const items = Array.isArray(essentials.items)
    ? essentials.items.flatMap((item) => {
        if (!isRecord(item)) return [];
        return [
          {
            label: stringValue(item.label, ""),
            href: stringValue(item.href, ""),
            icon: stringValue(item.icon, "coffee"),
          },
        ];
      })
    : defaultContent.essentials.items;

  const canvasElements = Array.isArray(hero.canvasElements)
    ? hero.canvasElements
        .map(normalizeCanvasLayer)
        .filter((layer): layer is AboutPageCanvasLayer => layer !== null)
    : defaultContent.hero.canvasElements;

  return {
    theme: {
      pageBackground: safeAboutColor(
        stringValue(theme.pageBackground, defaultContent.theme.pageBackground),
        defaultContent.theme.pageBackground
      ),
      textColor: safeAboutColor(
        stringValue(theme.textColor, defaultContent.theme.textColor),
        defaultContent.theme.textColor
      ),
      accentColor: safeAboutColor(
        stringValue(theme.accentColor, defaultContent.theme.accentColor),
        defaultContent.theme.accentColor
      ),
      cardBackground: safeAboutColor(
        stringValue(theme.cardBackground, defaultContent.theme.cardBackground),
        defaultContent.theme.cardBackground
      ),
      lineColor: safeAboutColor(
        stringValue(theme.lineColor, defaultContent.theme.lineColor),
        defaultContent.theme.lineColor
      ),
    },
    hero: {
      backgroundImage: stringValue(
        hero.backgroundImage,
        defaultContent.hero.backgroundImage
      ),
      backgroundImageAlt: stringValue(
        hero.backgroundImageAlt,
        defaultContent.hero.backgroundImageAlt
      ),
      overlayColor: safeAboutColor(
        stringValue(hero.overlayColor, defaultContent.hero.overlayColor),
        defaultContent.hero.overlayColor
      ),
      overlayOpacity: numberValue(
        hero.overlayOpacity,
        defaultContent.hero.overlayOpacity,
        0,
        100
      ),
      canvasElements,
    },
    company: {
      label: stringValue(company.label, defaultContent.company.label),
      title: stringValue(company.title, defaultContent.company.title),
      body: stringValue(company.body, defaultContent.company.body),
      image: stringValue(company.image, defaultContent.company.image),
      imageAlt: stringValue(company.imageAlt, defaultContent.company.imageAlt),
    },
    essentials: {
      label: stringValue(essentials.label, defaultContent.essentials.label),
      description: stringValue(
        essentials.description,
        defaultContent.essentials.description
      ),
      items,
    },
    mission: {
      label: stringValue(mission.label, defaultContent.mission.label),
      items: stringList(mission.items, defaultContent.mission.items),
    },
    objectives: {
      label: stringValue(objectives.label, defaultContent.objectives.label),
      items: stringList(objectives.items, defaultContent.objectives.items),
    },
    featureImage: {
      src: stringValue(featureImage.src, defaultContent.featureImage.src),
      alt: stringValue(featureImage.alt, defaultContent.featureImage.alt),
    },
    footer: {
      logoImage: stringValue(footer.logoImage, defaultContent.footer.logoImage),
      logoImageAlt: stringValue(
        footer.logoImageAlt,
        defaultContent.footer.logoImageAlt
      ),
      statement: stringValue(footer.statement, defaultContent.footer.statement),
      tagline: stringValue(footer.tagline, defaultContent.footer.tagline),
    },
  };
}
