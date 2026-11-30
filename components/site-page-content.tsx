"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import Image from "@/components/media-image";
import { adminPageImageFolders } from "@/lib/admin/page-image-folders";
import { createClient } from "@/lib/supabase/client";

type PageSection = {
  id: string;
  title: string;
  description: string;
  image_src: string | null;
  image_alt: string;
  button_label: string;
  button_href: string;
  placement: "before" | "after";
  sort_order: number;
};

function pageSlugFromPath(pathname: string) {
  if (pathname === "/") return "homepage";
  const slug = pathname.split("/").filter(Boolean)[0];
  return adminPageImageFolders.some((page) => page.slug === slug) ? slug : null;
}

function ContentSection({ section }: { section: PageSection }) {
  const href = section.button_href.trim();
  const external = /^https?:\/\//i.test(href);
  const button = section.button_label.trim() && href ? (
    external ? (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center rounded-md bg-[#d0122d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#a91229]"
      >
        {section.button_label}
      </a>
    ) : (
      <Link
        href={href}
        className="inline-flex items-center rounded-md bg-[#d0122d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#a91229]"
      >
        {section.button_label}
      </Link>
    )
  ) : null;

  return (
    <section className="w-full border-y border-[#f3e5e7] bg-[#fffafb] py-10 sm:py-14">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        {section.image_src ? (
          <div className="relative min-h-64 overflow-hidden rounded-2xl bg-[#f7ecee]">
            <Image
              src={section.image_src}
              alt={section.image_alt || section.title}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ) : null}
        <div className={section.image_src ? "" : "lg:col-span-2"}>
          {section.title ? (
            <h2 className="font-serif text-3xl font-semibold text-[#35151c] sm:text-4xl">
              {section.title}
            </h2>
          ) : null}
          {section.description ? (
            <p className="mt-4 whitespace-pre-line text-base leading-7 text-[#654c51]">
              {section.description}
            </p>
          ) : null}
          {button ? <div className="mt-6">{button}</div> : null}
        </div>
      </div>
    </section>
  );
}

export function SitePageContent({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [sections, setSections] = useState<PageSection[]>([]);
  const [error, setError] = useState("");
  const pageSlug = pageSlugFromPath(pathname);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!pageSlug) {
        setSections([]);
        setError("");
        return;
      }

      const { data, error: loadError } = await createClient()
        .from("site_page_sections")
        .select(
          "id, title, description, image_src, image_alt, button_label, button_href, placement, sort_order"
        )
        .eq("page_slug", pageSlug)
        .eq("enabled", true)
        .order("sort_order", { ascending: true });

      if (!active) return;
      if (loadError) {
        console.error("Unable to load public page sections:", loadError.message);
        setError("Page content is temporarily unavailable.");
        setSections([]);
        return;
      }

      setError("");
      setSections((data ?? []) as PageSection[]);
    }

    void load();
    return () => {
      active = false;
    };
  }, [pageSlug]);

  const before = sections.filter((section) => section.placement === "before");
  const after = sections.filter((section) => section.placement === "after");

  return (
    <>
      {before.map((section) => (
        <ContentSection key={section.id} section={section} />
      ))}
      {error ? (
        <p
          role="status"
          className="mx-auto my-3 max-w-7xl px-4 text-sm text-[#81666b]"
        >
          {error}
        </p>
      ) : null}
      {children}
      {after.map((section) => (
        <ContentSection key={section.id} section={section} />
      ))}
    </>
  );
}
