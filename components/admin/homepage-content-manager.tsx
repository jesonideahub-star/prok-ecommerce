"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type HomepageContentSection = {
  slug: string;
  title: string;
  description: string;
  button_label: string;
  button_href: string;
  image_src: string | null;
  enabled: boolean;
  sort_order: number;
};

const defaultSections: HomepageContentSection[] = [
  {
    slug: "training-card",
    title: "Barista Training",
    description: "Learn. Practice. Master.",
    button_label: "Enroll Now",
    button_href: "/training",
    image_src: "/images/training-hero.png",
    enabled: true,
    sort_order: 20,
  },
  {
    slug: "coffee-card",
    title: "Marcafé",
    description: "Premium Italian roasted coffee for every cup.",
    button_label: "Explore Coffee",
    button_href: "/coffee",
    image_src: "/images/marcafe-roasted-beans.png",
    enabled: true,
    sort_order: 21,
  },
  {
    slug: "news",
    title: "News & Events",
    description: "Latest news on the homepage",
    button_label: "",
    button_href: "/news-events",
    image_src: null,
    enabled: true,
    sort_order: 8,
  },
];

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

function sectionLabel(slug: string) {
  if (slug === "training-card") return "Barista Training card";
  if (slug === "coffee-card") return "Marcafé card";
  return "News & Events heading";
}

export function HomepageContentManager() {
  const [sections, setSections] = useState(defaultSections);
  const [draft, setDraft] = useState<HomepageContentSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSections() {
      try {
        const { data, error: queryError } = await createClient()
          .from("homepage_sections")
          .select("slug, title, description, button_label, button_href, image_src, enabled, sort_order")
          .in("slug", defaultSections.map((section) => section.slug));

        if (queryError) throw queryError;
        if (!active) return;

        const rows = new Map((data ?? []).map((section) => [section.slug, section]));
        setSections(
          defaultSections.map((fallback) => {
            const section = rows.get(fallback.slug);
            return section
              ? {
                  ...fallback,
                  title: section.title ?? fallback.title,
                  description: section.description ?? "",
                  button_label: section.button_label ?? "",
                  button_href: section.button_href ?? "",
                  image_src: section.image_src,
                  enabled: section.enabled,
                  sort_order: section.sort_order,
                }
              : { ...fallback }
          })
        );
      } catch (queryError) {
        if (active) {
          setLoadError(
            getErrorMessage(queryError, "Unable to load homepage content.")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSections();
    return () => {
      active = false;
    };
  }, []);

  async function saveSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving || pendingUploads > 0) return;
    if (!draft.title.trim()) {
      setError("Enter a section title before saving.");
      return;
    }

    const destination = draft.button_href.trim();
    if (
      destination &&
      ((!destination.startsWith("/") || destination.startsWith("//")) &&
        !/^https?:\/\//i.test(destination))
    ) {
      setError("Enter a valid internal path or an http(s) URL.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("homepage_sections")
        .upsert(
          {
            slug: draft.slug,
            title: draft.title.trim(),
            description: draft.description.trim() || null,
            button_label: draft.button_label.trim() || null,
            button_href: destination || null,
            image_src: draft.image_src?.trim() || null,
            enabled: draft.enabled,
            sort_order: draft.sort_order,
          },
          { onConflict: "slug" }
        )
        .select("slug, title, description, button_label, button_href, image_src, enabled, sort_order")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("Supabase did not return the saved homepage content.");

      const saved: HomepageContentSection = {
        ...draft,
        title: data.title ?? draft.title,
        description: data.description ?? "",
        button_label: data.button_label ?? "",
        button_href: data.button_href ?? "",
        image_src: data.image_src,
        enabled: data.enabled,
        sort_order: data.sort_order,
      };
      setSections((current) =>
        current.map((section) => (section.slug === saved.slug ? saved : section))
      );
      setDraft(null);
      setNotice(`${sectionLabel(saved.slug)} saved.`);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save homepage content."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">Homepage Content</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Edit the Barista Training and Marcafé cards, plus the News &amp; Events
          heading and description. Manage the story and event cards separately.
        </p>
      </header>

      {loadError || error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError || error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          Loading homepage content…
        </p>
      ) : loadError ? null : (
        <>
          <div className="space-y-3">
            {sections.map((section) => {
              const isEditing = draft?.slug === section.slug;
              const isNews = section.slug === "news";

              return (
                <section
                  key={section.slug}
                  className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    {!isNews ? (
                      <AdminThumb src={section.image_src} alt={section.title} />
                    ) : null}
                    <div className="min-w-[180px] flex-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                        {section.enabled ? "Shown on homepage" : "Hidden from homepage"}
                      </p>
                      <h2 className="mt-1 font-semibold text-[#2b2118]">{section.title}</h2>
                      <p className="mt-1 text-sm text-zinc-500">{section.description}</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving || pendingUploads > 0 || Boolean(draft && !isEditing)}
                      onClick={() => {
                        setError("");
                        setNotice("");
                        setDraft(isEditing ? null : { ...section });
                      }}
                    >
                      {isEditing ? "Close editor" : "Edit"}
                    </Button>
                  </div>

                  {isEditing && draft ? (
                    <form
                      className="grid gap-4 rounded-lg bg-[#faf6ef] p-4 md:grid-cols-2"
                      onSubmit={(event) => void saveSection(event)}
                    >
                      <div className="space-y-2">
                        <Label htmlFor={`homepage-title-${section.slug}`}>
                          {isNews ? "Heading" : "Card name"}
                        </Label>
                        <Input
                          id={`homepage-title-${section.slug}`}
                          required
                          value={draft.title}
                          onChange={(event) =>
                            setDraft({ ...draft, title: event.target.value })
                          }
                        />
                        <Label htmlFor={`homepage-description-${section.slug}`}>
                          Description
                        </Label>
                        <textarea
                          id={`homepage-description-${section.slug}`}
                          className="min-h-24 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d0122d]"
                          value={draft.description}
                          onChange={(event) =>
                            setDraft({ ...draft, description: event.target.value })
                          }
                        />
                        {!isNews ? (
                          <>
                            <Label htmlFor={`homepage-button-${section.slug}`}>
                              Button text
                            </Label>
                            <Input
                              id={`homepage-button-${section.slug}`}
                              value={draft.button_label}
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  button_label: event.target.value,
                                })
                              }
                            />
                            <Label htmlFor={`homepage-link-${section.slug}`}>
                              Button destination
                            </Label>
                            <Input
                              id={`homepage-link-${section.slug}`}
                              value={draft.button_href}
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  button_href: event.target.value,
                                })
                              }
                            />
                          </>
                        ) : null}
                        <label className="flex items-center gap-2 text-sm text-[#2b2118]">
                          <input
                            type="checkbox"
                            checked={draft.enabled}
                            onChange={(event) =>
                              setDraft({ ...draft, enabled: event.target.checked })
                            }
                          />
                          Show on homepage
                        </label>
                      </div>

                      <div className="space-y-3">
                        {!isNews ? (
                          <MediaPicker
                            label="Card image"
                            value={draft.image_src}
                            assignedTo={`homepage-content:${section.slug}`}
                            bucketName="homepage-media"
                            onBusyChange={(busy) =>
                              setPendingUploads((current) =>
                                Math.max(0, current + (busy ? 1 : -1))
                              )
                            }
                            onChange={(image_src) =>
                              setDraft({ ...draft, image_src })
                            }
                          />
                        ) : null}
                        <div className="flex gap-2">
                          <Button type="submit" disabled={saving || pendingUploads > 0}>
                            {saving ? "Saving…" : "Save changes"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={saving || pendingUploads > 0}
                            onClick={() => setDraft(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </form>
                  ) : null}
                </section>
              );
            })}
          </div>

          <section className="rounded-xl border border-[#eadfce] bg-white p-4">
            <h2 className="font-semibold text-[#2b2118]">Homepage story cards</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Published News and Events records appear here. Edit their titles,
              descriptions, images, visibility, and display order in their managers.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/admin/news" className={buttonVariants({ size: "sm" })}>
                Manage News
              </Link>
              <Link
                href="/admin/events"
                className={buttonVariants({ size: "sm", variant: "outline" })}
              >
                Manage Events
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
