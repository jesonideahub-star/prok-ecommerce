export type AdPlacement = "header" | "home" | "infeed" | "article" | "footer";

const adsenseClient = "ca-pub-5885154240178213";

export function getAdsenseClient() {
  return process.env.NODE_ENV === "production" ? adsenseClient : "";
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
