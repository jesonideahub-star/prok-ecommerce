"use client";

import { useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type LimitedOffer = {
  slug: string;
  eyebrow: string | null;
  title: string | null;
  description: string | null;
  button_label: string | null;
  button_href: string | null;
  tagline: string | null;
  image_src: string | null;
  enabled: boolean;
  sort_order: number;
};

const defaultOffer: LimitedOffer = {
  slug: "promo",
  eyebrow: "Limited Time Offer",
  title: "Get 20% OFF",
  description: "On selected coffee products",
  button_label: "Shop the Deal",
  button_href: "/coffee",
  tagline: "Better Coffee,\nGreater Moments",
  image_src: "/images/marcafe-roasted-beans.png",
  enabled: true,
  sort_order: 19,
};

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

export function HomepageLimitedOfferManager() {
  const [offer, setOffer] = useState<LimitedOffer | null>(null);
  const [draft, setDraft] = useState<LimitedOffer | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOffer() {
      try {
        const { data, error: queryError } = await createClient()
          .from("homepage_sections")
          .select("slug, eyebrow, title, description, button_label, button_href, tagline, image_src, enabled, sort_order")
          .eq("slug", "promo")
          .maybeSingle();

        if (queryError) throw queryError;
        if (!active) return;
        setOffer(data);
      } catch (loadError) {
        if (active) {
          setLoadError(getErrorMessage(loadError, "Unable to load the limited offer."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOffer();
    return () => {
      active = false;
    };
  }, []);

  function startAdd() {
    setDraft({ ...defaultOffer });
    setIsAdding(true);
    setConfirmDelete(false);
    setError("");
    setNotice("");
  }

  function startEdit() {
    if (!offer) return;
    setDraft({ ...offer });
    setIsAdding(false);
    setConfirmDelete(false);
    setError("");
    setNotice("");
  }

  async function saveOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving || pendingUploads > 0) return;
    if (!draft.title?.trim()) {
      setError("Enter a headline before saving.");
      return;
    }

    const destination = draft.button_href?.trim() || "/coffee";
    if (!destination.startsWith("/") || destination.startsWith("//")) {
      setError("Enter an internal destination path starting with /.");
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
            slug: "promo",
            eyebrow: draft.eyebrow?.trim() || null,
            title: draft.title.trim(),
            description: draft.description?.trim() || null,
            button_label: draft.button_label?.trim() || "Shop the Deal",
            button_href: destination,
            tagline: draft.tagline?.trim() || null,
            image_src: draft.image_src?.trim() || null,
            enabled: draft.enabled,
            sort_order: draft.sort_order,
          },
          { onConflict: "slug" }
        )
        .select("slug, eyebrow, title, description, button_label, button_href, tagline, image_src, enabled, sort_order")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("Supabase did not return the saved limited offer.");

      setOffer(data);
      setDraft(null);
      setIsAdding(false);
      setNotice("Limited offer saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save the limited offer."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteOffer() {
    if (!offer || saving) return;
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const { data, error: deleteError } = await createClient()
        .from("homepage_sections")
        .delete()
        .eq("slug", "promo")
        .select("slug")
        .maybeSingle();

      if (deleteError) throw deleteError;
      if (!data) throw new Error("No limited offer was deleted from Supabase.");

      setOffer(null);
      setDraft(null);
      setConfirmDelete(false);
      setNotice("Limited offer deleted from the homepage.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete the limited offer."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">Limited Offer</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage the homepage offer text, destination, visibility, and image.
        </p>
      </header>

      {error || loadError ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error || loadError}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          Loading limited offer…
        </p>
      ) : null}

      {!loading && !loadError && offer && !draft ? (
        <section className="flex flex-wrap items-center gap-4 rounded-xl border border-[#eadfce] bg-white p-4">
          <AdminThumb src={offer.image_src} alt={offer.title || "Limited offer"} />
          <div className="min-w-[220px] flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {offer.enabled ? "Shown on homepage" : "Hidden from homepage"}
            </p>
            <h2 className="mt-1 font-semibold text-[#2b2118]">
              {offer.title || "Untitled offer"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">{offer.description}</p>
          </div>
          <Button type="button" variant="outline" onClick={startEdit}>
            Edit offer
          </Button>
          <Button
            type="button"
            variant="outline"
            className="text-red-700"
            onClick={() => setConfirmDelete(true)}
          >
            Delete offer
          </Button>
        </section>
      ) : null}

      {!loading && !loadError && !offer && !draft ? (
        <section className="rounded-xl border border-dashed border-[#d8c8b3] bg-white p-6 text-center">
          <p className="text-sm text-zinc-600">There is no limited offer on the homepage.</p>
          <Button type="button" className="mt-4" onClick={startAdd}>
            Add limited offer
          </Button>
        </section>
      ) : null}

      {confirmDelete && offer ? (
        <div
          role="alertdialog"
          aria-labelledby="delete-limited-offer-title"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p id="delete-limited-offer-title" className="min-w-[220px] flex-1 text-sm text-red-900">
            Delete this limited offer? It will be removed from the homepage.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={saving}
            onClick={() => setConfirmDelete(false)}
          >
            Cancel
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={() => void deleteOffer()}>
            {saving ? "Deleting…" : "Confirm delete"}
          </Button>
        </div>
      ) : null}

      {!loading && !loadError && draft ? (
        <form
          className="grid gap-4 rounded-xl border border-[#eadfce] bg-white p-4 md:grid-cols-2"
          onSubmit={(event) => void saveOffer(event)}
        >
          <div className="space-y-3">
            <h2 className="font-semibold text-[#2b2118]">
              {isAdding ? "Add limited offer" : "Edit limited offer"}
            </h2>
            <div className="space-y-2">
              <Label htmlFor="limited-offer-eyebrow">Eyebrow text</Label>
              <Input
                id="limited-offer-eyebrow"
                value={draft.eyebrow ?? ""}
                onChange={(event) => setDraft({ ...draft, eyebrow: event.target.value })}
              />
              <Label htmlFor="limited-offer-title">Headline</Label>
              <Input
                id="limited-offer-title"
                required
                value={draft.title ?? ""}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              />
              <Label htmlFor="limited-offer-description">Description</Label>
              <textarea
                id="limited-offer-description"
                className="min-h-20 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d0122d]"
                value={draft.description ?? ""}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
              <Label htmlFor="limited-offer-button">Button text</Label>
              <Input
                id="limited-offer-button"
                value={draft.button_label ?? ""}
                onChange={(event) => setDraft({ ...draft, button_label: event.target.value })}
              />
              <Label htmlFor="limited-offer-href">Button destination</Label>
              <Input
                id="limited-offer-href"
                value={draft.button_href ?? ""}
                placeholder="/coffee"
                onChange={(event) => setDraft({ ...draft, button_href: event.target.value })}
              />
              <Label htmlFor="limited-offer-tagline">Right-side tagline</Label>
              <textarea
                id="limited-offer-tagline"
                className="min-h-20 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d0122d]"
                value={draft.tagline ?? ""}
                onChange={(event) => setDraft({ ...draft, tagline: event.target.value })}
              />
              <label className="flex items-center gap-2 text-sm text-[#2b2118]">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}
                />
                Show on homepage
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <MediaPicker
              label="Offer image"
              value={draft.image_src}
              assignedTo="homepage-limited-offer"
              bucketName="homepage-media"
              onBusyChange={(busy) =>
                setPendingUploads((current) => Math.max(0, current + (busy ? 1 : -1)))
              }
              onChange={(image_src) => setDraft({ ...draft, image_src })}
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={saving || pendingUploads > 0}>
                {saving ? "Saving…" : isAdding ? "Add limited offer" : "Save offer"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={saving || pendingUploads > 0}
                onClick={() => {
                  setDraft(null);
                  setIsAdding(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      ) : null}
    </div>
  );
}
