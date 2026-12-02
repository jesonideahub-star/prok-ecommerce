import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { MetadataRoute } from "next";

import {
  mapEventItem,
  mapNewsItem,
} from "@/components/news-events/news-events-data";
import { mapEventRow, mapNewsRow } from "@/lib/cms/public";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { mediaUrl } from "@/lib/supabase/media";
import { siteContact } from "@/lib/site";

const pages = [
  "/",
  "/about-us",
  "/brands",
  "/espresso-machines",
  "/grinders",
  "/coffee",
  "/flavours",
  "/cleaning-solution",
  "/services",
  "/training",
  "/news-events",
  "/contact",
] as const;

export const revalidate = 3600;

function absoluteUrl(path: string) {
  return new URL(path, siteContact.website).toString();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { url, key } = getSupabaseEnv();
  const supabase = createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
  const [products, news, events] = await Promise.all([
    supabase
      .from("products")
      .select("slug, image_src")
      .eq("status", "published"),
    supabase
      .from("news")
      .select("id, title, tag, date_label, published_at, href, excerpt, image_src, alt, featured, status")
      .eq("status", "published"),
    supabase
      .from("events")
      .select(
        "id, title, description, image_src, event_date, start_time, end_time, location, category, registration_href, featured, status"
      )
      .eq("status", "published"),
  ]);

  if (products.error) throw products.error;
  if (news.error) throw news.error;
  if (events.error) throw events.error;

  const staticPages: MetadataRoute.Sitemap = pages.map((path) => ({
    url: `${siteContact.website}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));

  const productPages: MetadataRoute.Sitemap = (products.data ?? []).map(
    (product) => ({
      url: absoluteUrl(`/products/${encodeURIComponent(product.slug)}`),
      ...(product.image_src
        ? {
            images: [
              absoluteUrl(mediaUrl(product.image_src)),
            ],
          }
        : {}),
    })
  );
  const articlePaths = [
    ...(news.data ?? []).map((row) =>
      mapNewsItem(mapNewsRow(row as Record<string, unknown>)).href
    ),
    ...(events.data ?? []).map((row) =>
      mapEventItem(mapEventRow(row as Record<string, unknown>)).href
    ),
  ];
  const articlePages: MetadataRoute.Sitemap = [
    ...new Set(articlePaths),
  ].map((path) => ({ url: absoluteUrl(path) }));

  return [...staticPages, ...productPages, ...articlePages];
}
