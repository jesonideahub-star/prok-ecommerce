import { brandPageHref } from "@/lib/site";

export type NavigationMenuKey =
  | "brands"
  | "espresso-machines"
  | "grinders"
  | "coffee"
  | "flavours";

export type NavigationMenuLink = {
  label: string;
  href: string;
  slug: string;
  icon: string;
};

export type NavigationMenuImage = {
  src: string;
  alt: string;
};

export type NavigationFeaturedItem = {
  name: string;
  image: string;
  alt: string;
  href: string;
  cta: string;
};

export type NavigationPopupContent = {
  categoriesHeading: string;
  categories: NavigationMenuLink[];
  exploreHeading: string;
  exploreLinks: NavigationMenuLink[];
  heroTitle: string;
  heroDescription: string;
  heroImage: string;
  heroImageAlt: string;
  heroImages: NavigationMenuImage[];
  buttonLabel: string;
  buttonHref: string;
  featuredHeading: string;
  featuredItems: NavigationFeaturedItem[];
};

export const DEFAULT_NAVIGATION_MENU_CONTENT: Record<
  NavigationMenuKey,
  NavigationPopupContent
> = {
  brands: {
    categoriesHeading: "OUR BRANDS",
    categories: [
      { label: "Espresso Machines", href: "/espresso-machines", slug: "", icon: "coffee" },
      { label: "Grinders", href: "/grinders", slug: "", icon: "settings" },
      { label: "Coffee", href: "/coffee", slug: "", icon: "bean" },
      { label: "Flavours", href: "/flavours", slug: "", icon: "flavour" },
      { label: "Accessories", href: "/brands#our-brands", slug: "", icon: "package" },
    ],
    exploreHeading: "",
    exploreLinks: [],
    heroTitle: "Premium\nBrands.",
    heroDescription: "Exceptional Quality.\nTrusted by Coffee Professionals.",
    heroImage: "/images/about-machines.png",
    heroImageAlt: "Espresso machine and grinder for coffee professionals",
    heroImages: [],
    buttonLabel: "View All Brands",
    buttonHref: "/brands",
    featuredHeading: "FEATURED BRANDS",
    featuredItems: [
      {
        name: "Catcher Gourmet",
        image: "/images/brand-catcher-official.png",
        alt: "Catcher Gourmet",
        href: brandPageHref("Catcher Gourmet"),
        cta: "",
      },
      {
        name: "Casadio",
        image: "/images/brand-casadio-official.png",
        alt: "Casadio",
        href: brandPageHref("Casadio"),
        cta: "",
      },
      {
        name: "Eureka 1920",
        image: "/images/brand-eureka-official.png",
        alt: "Eureka 1920",
        href: brandPageHref("Eureka 1920"),
        cta: "",
      },
      {
        name: "Slayer",
        image: "/images/brand-slayer-official.png",
        alt: "Slayer",
        href: brandPageHref("Slayer"),
        cta: "",
      },
      {
        name: "La Nuova Era",
        image: "/images/brand-lanuovaera-official.png",
        alt: "La Nuova Era",
        href: brandPageHref("La Nuova Era"),
        cta: "",
      },
      {
        name: "Marcafé",
        image: "/images/brand-marcafe.png",
        alt: "Marcafé",
        href: brandPageHref("Marcafé"),
        cta: "",
      },
      {
        name: "puly CAFF",
        image: "/images/brand-pulycaff-official.png",
        alt: "puly CAFF",
        href: brandPageHref("puly CAFF"),
        cta: "",
      },
      {
        name: "didiesse",
        image: "/images/brand-didiesse-official.png",
        alt: "didiesse",
        href: brandPageHref("didiesse"),
        cta: "",
      },
    ],
  },
  "espresso-machines": {
    categoriesHeading: "CATEGORIES",
    categories: [
      { label: "Café", href: "/espresso-machines?use=cafe", slug: "cafe", icon: "coffee" },
      {
        label: "Restaurant",
        href: "/espresso-machines?use=restaurant",
        slug: "restaurant",
        icon: "restaurant",
      },
      { label: "Hotel", href: "/espresso-machines?use=hotel", slug: "hotel", icon: "hotel" },
      { label: "Office", href: "/espresso-machines?use=office", slug: "office", icon: "office" },
      { label: "Home", href: "/espresso-machines?use=home", slug: "home", icon: "home" },
    ],
    exploreHeading: "EXPLORE ESPRESSO MACHINES",
    exploreLinks: [
      { label: "Single Group", href: "/espresso-machines?group=1", slug: "", icon: "" },
      { label: "Double Group", href: "/espresso-machines?group=2", slug: "", icon: "" },
    ],
    heroTitle: "Espresso\nMachines",
    heroDescription: "Precision. Performance.\nExceptional Coffee.",
    heroImage: "/images/about-machines.png",
    heroImageAlt: "",
    heroImages: [],
    buttonLabel: "View All Espresso Machines",
    buttonHref: "/espresso-machines",
    featuredHeading: "FEATURED BRANDS",
    featuredItems: [
      {
        name: "La Nuova Era",
        image: "/images/product-la-nuova-era-anniversario.png",
        href: "/espresso-machines?brand=la-nuova-era",
        alt: "La Nuova Era espresso machine",
        cta: "Explore Brand",
      },
      {
        name: "Slayer",
        image: "/images/product-slayer-ep.png",
        href: "/espresso-machines?brand=slayer",
        alt: "Slayer espresso machine",
        cta: "Explore Brand",
      },
      {
        name: "Casadio",
        image: "/images/product-casadio-nettuno-a2.jpg",
        href: "/espresso-machines?brand=casadio",
        alt: "Casadio espresso machine",
        cta: "Explore Brand",
      },
      {
        name: "didiesse",
        image: "/images/didiesse-espresso-menu.jpg",
        href: "/espresso-machines?brand=didiesse",
        alt: "Didiesse espresso machine",
        cta: "Explore Brand",
      },
    ],
  },
  grinders: {
    categoriesHeading: "CATEGORIES",
    categories: [
      { label: "Café", href: "/grinders?use=cafe", slug: "cafe", icon: "coffee" },
      {
        label: "Restaurant",
        href: "/grinders?use=restaurant",
        slug: "restaurant",
        icon: "restaurant",
      },
      { label: "Hotel", href: "/grinders?use=hotel", slug: "hotel", icon: "hotel" },
      { label: "Office", href: "/grinders?use=office", slug: "office", icon: "office" },
      { label: "Home", href: "/grinders?use=home", slug: "home", icon: "home" },
    ],
    exploreHeading: "",
    exploreLinks: [],
    heroTitle: "Coffee\nGrinders",
    heroDescription: "Precision. Consistency. Exceptional Coffee.",
    heroImage: "",
    heroImageAlt: "",
    heroImages: [
      { src: "/images/hero-grinder-silenzio.png", alt: "Eureka Mignon Silenzio grinder" },
      { src: "/images/hero-grinder-firenze.png", alt: "Eureka Firenze 75 grinder" },
    ],
    buttonLabel: "View All Grinders",
    buttonHref: "/grinders",
    featuredHeading: "FEATURED BRANDS",
    featuredItems: [
      {
        name: "",
        image: "/images/brand-eureka-official.png",
        alt: "Eureka 1920",
        href: "/grinders?brand=eureka-1920",
        cta: "",
      },
    ],
  },
  coffee: {
    categoriesHeading: "Coffee Categories",
    categories: [
      {
        label: "Roasted Coffee Beans",
        href: "/coffee?category=beans",
        slug: "",
        icon: "bean",
      },
      { label: "Pods", href: "/coffee?category=pods", slug: "", icon: "flavour" },
    ],
    exploreHeading: "",
    exploreLinks: [],
    heroTitle: "Coffee",
    heroDescription: "Premium Coffee for\nExceptional Taste.",
    heroImage: "/images/hero-beans.png",
    heroImageAlt: "",
    heroImages: [],
    buttonLabel: "View All Coffee",
    buttonHref: "/coffee",
    featuredHeading: "",
    featuredItems: [],
  },
  flavours: {
    categoriesHeading: "Flavour Categories",
    categories: [
      { label: "Syrups", href: "/flavours?tab=syrups", slug: "", icon: "flavour" },
      { label: "Sauce", href: "/flavours?tab=sauce", slug: "", icon: "sauce" },
      { label: "Powdered Mix", href: "/flavours?tab=powder", slug: "", icon: "milk" },
    ],
    exploreHeading: "Explore Flavours",
    exploreLinks: [
      { label: "Premium Syrups", href: "/flavours?tab=syrups", slug: "", icon: "" },
      { label: "Gourmet Sauces", href: "/flavours?tab=sauce", slug: "", icon: "" },
      { label: "Powdered Mixes", href: "/flavours?tab=powder", slug: "", icon: "" },
    ],
    heroTitle: "Flavours",
    heroDescription: "Enhance Every Sip.\nCreate Unforgettable Taste.",
    heroImage: "",
    heroImageAlt: "",
    heroImages: [
      { src: "/images/syrup-chocolate-cutout.png", alt: "Catcher Gourmet chocolate syrup" },
      { src: "/images/syrup-caramel-2l-cutout.png", alt: "Catcher Gourmet caramel syrup" },
      { src: "/images/syrup-matcha-cutout.png", alt: "Catcher Gourmet matcha syrup" },
      { src: "/images/syrup-hazelnut-cutout.png", alt: "Catcher Gourmet hazelnut syrup" },
      {
        src: "/images/syrup-white-chocolate-cutout.png",
        alt: "Catcher Gourmet white chocolate syrup",
      },
      { src: "/images/syrup-pistachio-cutout.png", alt: "Catcher Gourmet pistachio syrup" },
    ],
    buttonLabel: "View All Flavours",
    buttonHref: "/flavours",
    featuredHeading: "",
    featuredItems: [],
  },
};

export function isNavigationMenuKey(value: string): value is NavigationMenuKey {
  return value in DEFAULT_NAVIGATION_MENU_CONTENT;
}

export function normalizeNavigationPopupContent(
  menuKey: NavigationMenuKey,
  value: unknown
): NavigationPopupContent {
  const defaults = DEFAULT_NAVIGATION_MENU_CONTENT[menuKey];
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;

  const content = value as Partial<NavigationPopupContent>;
  const stringValue = (field: keyof NavigationPopupContent, fallback: string) =>
    typeof content[field] === "string" ? (content[field] as string) : fallback;
  const arrayValue = <T>(field: keyof NavigationPopupContent, fallback: T[]): T[] =>
    Array.isArray(content[field]) ? (content[field] as T[]) : fallback;

  return {
    categoriesHeading: stringValue("categoriesHeading", defaults.categoriesHeading),
    categories: arrayValue("categories", defaults.categories),
    exploreHeading: stringValue("exploreHeading", defaults.exploreHeading),
    exploreLinks: arrayValue("exploreLinks", defaults.exploreLinks),
    heroTitle: stringValue("heroTitle", defaults.heroTitle),
    heroDescription: stringValue("heroDescription", defaults.heroDescription),
    heroImage: stringValue("heroImage", defaults.heroImage),
    heroImageAlt: stringValue("heroImageAlt", defaults.heroImageAlt),
    heroImages: arrayValue("heroImages", defaults.heroImages),
    buttonLabel: stringValue("buttonLabel", defaults.buttonLabel),
    buttonHref: stringValue("buttonHref", defaults.buttonHref),
    featuredHeading: stringValue("featuredHeading", defaults.featuredHeading),
    featuredItems: arrayValue("featuredItems", defaults.featuredItems),
  };
}
