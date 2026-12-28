export type AdPlacement = "header" | "home" | "infeed" | "article" | "footer";

const adsenseClient = "ca-pub-24954132679632375";

export function getAdsenseClient() {
  if (process.env.NODE_ENV !== "production") return "";

  return process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || adsenseClient;
}

export function getAdsenseSlot(placement: AdPlacement) {
  const envKey = {
    header: "NEXT_PUBLIC_ADSENSE_SLOT_HEADER",
    home: "NEXT_PUBLIC_ADSENSE_SLOT_HOME",
    infeed: "NEXT_PUBLIC_ADSENSE_SLOT_INFEED",
    article: "NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE",
    footer: "NEXT_PUBLIC_ADSENSE_SLOT_FOOTER",
  }[placement];
  return process.env[envKey]?.trim() ?? "";
}
