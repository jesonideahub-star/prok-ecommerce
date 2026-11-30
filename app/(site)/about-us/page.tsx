import type { Metadata } from "next";

import { AboutPage } from "@/components/about-us/about-page";
import {
  defaultAboutPageContent,
  normalizeAboutPageContent,
} from "@/lib/cms/about-page";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "About Us | Prokrate International",
  description:
    "Prokrate International Trading Corporation — premium coffee machines, grinders, beans, and barista support.",
};

export default async function Page() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("about_page_templates")
    .select("content")
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Unable to load the active About Us template:", error.message);
  }

  return (
    <AboutPage
      content={data?.content
        ? normalizeAboutPageContent(data.content)
        : defaultAboutPageContent}
    />
  );
}
