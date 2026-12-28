import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import Script from "next/script";

import { getAdsenseClient } from "@/lib/ads";
import { consentBootScript } from "@/lib/consent";
import { siteContact } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const adsenseClient = getAdsenseClient();
const siteTitle = "Prokrate International | Coffee Equipment Philippines";
const siteDescription =
  "Shop commercial espresso machines, grinders, specialty coffee, and barista training from Prokrate International in the Philippines.";
const siteLogo = "/images/PITCORP.png";
const siteIcon = "/images/pitcorp-favicon.png";
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteContact.website}/#organization`,
  name: siteContact.legalName,
  url: siteContact.website,
  logo: new URL(siteIcon, siteContact.website).toString(),
  image: new URL(siteLogo, siteContact.website).toString(),
  telephone: siteContact.phones,
  address: {
    "@type": "PostalAddress",
    streetAddress: "Unit 112 GF Goldwin Bldg., Quirino Avenue",
    addressLocality: "Davao City",
    addressCountry: "PH",
  },
  areaServed: {
    "@type": "Country",
    name: "Philippines",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const pathname = (await headers()).get("x-pathname") || "/";

  return {
    metadataBase: new URL(siteContact.website),
    title: siteTitle,
    description: siteDescription,
    applicationName: siteContact.shortName,
    alternates: {
      canonical: pathname,
    },
    icons: {
      icon: siteIcon,
      apple: siteIcon,
    },
    openGraph: {
      type: "website",
      locale: "en_PH",
      siteName: siteContact.legalName,
      title: siteTitle,
      description: siteDescription,
      url: pathname,
      images: [
        {
          url: siteLogo,
          width: 3508,
          height: 1374,
          alt: "PITCORP",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: siteDescription,
      images: [siteLogo],
    },
    ...(adsenseClient
      ? { other: { "google-adsense-account": adsenseClient } }
      : {}),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") ?? "";
  const showAds = Boolean(adsenseClient) && !pathname.startsWith("/admin");

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#fff6ee]">
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
          }}
        />
        <Script id="consent-boot" strategy="beforeInteractive">
          {consentBootScript}
        </Script>
        {showAds ? (
          <Script
            id="adsense"
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
