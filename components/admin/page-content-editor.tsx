"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminPageImageFolders } from "@/lib/admin/page-image-folders";
import { createClient } from "@/lib/supabase/client";

type PageSection = {
  id: string;
  page_slug: string;
  title: string;
  description: string;
  image_src: string | null;
  image_alt: string;
  button_label: string;
  button_href: string;
  placement: "before" | "after";
  sort_order: number;
  enabled: boolean;
};

type SectionDraft = Omit<PageSection, "id">;

function blankSection(pageSlug: string, sortOrder: number): SectionDraft {
  return {
    page_slug: pageSlug,
    title: "",
    description: "",
    image_src: "",
    image_alt: "",
    button_label: "",
    button_href: "",
    placement: "after",
    sort_order: sortOrder,
    enabled: true,
  };
}

export function PageContentEditor({
  pageSlug,
  pageLabel,
}: {
  pageSlug: string;
  pageLabel: string;
}) {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [draft, setDraft] = useState<SectionDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadSections = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("site_page_sections")
      .select("*")
      .eq("page_slug", pageSlug)
      .order("sort_order", { ascending: true });

    return {
      sections: (data ?? []) as PageSection[],
      error: loadError?.message ?? "",
    };
  }, [pageSlug]);

  useEffect(() => {
    let active = true;
    void loadSections().then(({ sections: loadedSections, error: loadError }) => {
      if (!active) return;
      setSections(loadedSections);
      setError(loadError);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [loadSections]);

  function startEditing(section: PageSection) {
    const { id, ...values } = section;
    setDraft(values);
    setEditingId(id);
    setError("");
    setMessage("");
  }

  function cancelEditing() {
    setDraft(null);
    setEditingId(null);
  }

  async function saveSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || imageBusy) return;
    if (
      !draft.title.trim() &&
      !draft.description.trim() &&
      !draft.image_src?.trim()
    ) {
      setError("Add a title, text, or image before saving this section.");
      return;
    }
    if (Boolean(draft.button_label.trim()) !== Boolean(draft.button_href.trim())) {
      setError("Enter both a button label and button link, or leave both blank.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const supabase = createClient();
    const result = editingId
      ? await supabase
          .from("site_page_sections")
          .update(draft)
          .eq("id", editingId)
      : await supabase.from("site_page_sections").insert(draft);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setMessage(editingId ? "Section updated." : "Section created.");
    setDraft(null);
    setEditingId(null);
    setLoading(true);
    const { sections: loadedSections, error: loadError } = await loadSections();
    setSections(loadedSections);
    setError(loadError);
    setLoading(false);
    setSaving(false);
  }

  async function deleteSection(id: string) {
    if (!window.confirm("Delete this page section? This will not delete its image.")) {
      return;
    }

    setDeletingId(id);
    setError("");
    setMessage("");
    const { error: deleteError } = await createClient()
      .from("site_page_sections")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      setDeletingId(null);
      return;
    }

    setSections((current) => current.filter((section) => section.id !== id));
    setMessage("Section deleted.");
    setDeletingId(null);
  }

  const imageFolder = adminPageImageFolders.find((page) => page.slug === pageSlug);
  const imagePageHref =
    imageFolder && "href" in imageFolder
      ? imageFolder.href
      : `/admin/page-images/${pageSlug}`;

  return (
    <main className="mx-auto max-w-[1200px] space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#35151c] sm:text-3xl">
            {pageLabel} Page Editor
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#81666b]">
            Add and manage image-and-text sections around this page. Product,
            brand, training, and news listings remain managed in their existing
            admin sections.
          </p>
        </div>
        <Link
          href={imagePageHref}
          className="inline-flex h-10 items-center rounded-md border border-[#ead4d8] bg-white px-4 text-sm font-medium text-[#593b41] hover:bg-[#fff3f4]"
        >
          Back to page images
        </Link>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}

      {draft ? (
        <form
          onSubmit={(event) => void saveSection(event)}
          className="space-y-5 rounded-2xl border border-[#f1d9dd] bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#35151c]">
              {editingId ? "Edit section" : "Create section"}
            </h2>
            <Button type="button" variant="outline" onClick={cancelEditing}>
              Cancel
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="page-section-title">Section title</Label>
              <Input
                id="page-section-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
                placeholder="Add a heading"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="page-section-order">Display order</Label>
              <Input
                id="page-section-order"
                type="number"
                value={draft.sort_order}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    sort_order: Number(event.target.value) || 0,
                  })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="page-section-description">Text</Label>
            <textarea
              id="page-section-description"
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
              rows={5}
              className="flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              placeholder="Write the section content"
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <MediaPicker
              label="Section image"
              value={draft.image_src}
              onChange={(image_src) => setDraft({ ...draft, image_src })}
              assignedTo={pageSlug}
              onBusyChange={setImageBusy}
            />
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="page-section-image-alt">Image description</Label>
                <Input
                  id="page-section-image-alt"
                  value={draft.image_alt}
                  onChange={(event) =>
                    setDraft({ ...draft, image_alt: event.target.value })
                  }
                  placeholder="Describe the image"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="page-section-button-label">Button label</Label>
                <Input
                  id="page-section-button-label"
                  value={draft.button_label}
                  onChange={(event) =>
                    setDraft({ ...draft, button_label: event.target.value })
                  }
                  placeholder="Learn more"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="page-section-button-href">Button link</Label>
                <Input
                  id="page-section-button-href"
                  value={draft.button_href}
                  onChange={(event) =>
                    setDraft({ ...draft, button_href: event.target.value })
                  }
                  placeholder="/about-us"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="page-section-placement">Placement</Label>
                  <select
                    id="page-section-placement"
                    value={draft.placement}
                    onChange={(event) => {
                      const placement = event.target.value;
                      if (placement === "before" || placement === "after") {
                        setDraft({ ...draft, placement });
                      }
                    }}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="before">Before page content</option>
                    <option value="after">After page content</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-[#593b41]">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(event) =>
                      setDraft({ ...draft, enabled: event.target.checked })
                    }
                  />
                  Show on website
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving || imageBusy}>
              {saving ? "Saving..." : editingId ? "Save changes" : "Create section"}
            </Button>
          </div>
        </form>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#35151c]">Page sections</h2>
          <Button
            type="button"
            disabled={loading || Boolean(draft)}
            onClick={() => {
              const nextOrder =
                Math.max(-1, ...sections.map((section) => section.sort_order)) + 1;
              setDraft(blankSection(pageSlug, nextOrder));
              setEditingId(null);
              setError("");
              setMessage("");
            }}
          >
            {sections.length ? "Add section" : "Create Editor"}
          </Button>
        </div>

        {loading ? (
          <p className="rounded-xl border border-[#f1d9dd] bg-white px-4 py-6 text-sm text-[#81666b]">
            Loading page sections…
          </p>
        ) : sections.length ? (
          sections.map((section) => (
            <article
              key={section.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#f1d9dd] bg-white p-4"
            >
              <div>
                <h3 className="font-semibold text-[#35151c]">
                  {section.title || "Untitled section"}
                </h3>
                <p className="mt-1 text-xs text-[#81666b]">
                  {section.placement === "before" ? "Before" : "After"} page
                  content · Order {section.sort_order} ·{" "}
                  {section.enabled ? "Visible" : "Hidden"}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => startEditing(section)}
                  disabled={Boolean(draft) || deletingId === section.id}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void deleteSection(section.id)}
                  disabled={Boolean(draft) || deletingId === section.id}
                >
                  {deletingId === section.id ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-[#e7c6cc] bg-white px-4 py-8 text-center text-sm text-[#81666b]">
            No page sections yet. Create an editor section to add content to this
            page.
          </p>
        )}
      </section>
    </main>
  );
}
