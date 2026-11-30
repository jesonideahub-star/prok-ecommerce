import type { ReactNode } from "react";

import { CookieBanner } from "@/components/ads/cookie-banner";
import { PartnerCta } from "@/components/partner-cta";
import { SitePageContent } from "@/components/site-page-content";
import { SiteChat } from "@/components/site-chat";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="public-site-content flex min-h-0 flex-1 flex-col">
        <SitePageContent>{children}</SitePageContent>
      </div>
      <PartnerCta />
      <SiteFooter />
      <CookieBanner />
      <SiteChat />
    </>
  );
}
