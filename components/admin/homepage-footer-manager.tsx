"use client";

import { useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type FooterDetails = {
  slug: string;
  title: string;
  description: string;
  image_src: string;
  enabled: boolean;
  sort_order: number;
};

const defaultFooterDetails: FooterDetails = {
  slug: "partner-cta",
  title: "Partner with Prokrate",
  description:
    "Experience the difference of working with the leading brands in the coffee industry.",
  image_src: "/images/about-latte.png",
  enabled: true,
  sort_order: 22,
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

export function HomepageFooterManager() {
  const [details, setDetails] = useState<FooterDetails | null>(null);
  const [draft, setDraft] = useState<FooterDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDetails() {
      try {
        const { data, error: queryError } = await createClient()
          .from("homepage_sections")
          .select("slug, title, description, image_src, enabled, sort_order")
          .eq("slug", defaultFooterDetails.slug)
          .maybeSingle();

        if (queryError) throw queryError;
        if (!active || !data) return;

        setDetails({
          slug: data.slug,
          title: data.title ?? "",
          description: data.description ?? "",
          image_src: data.image_src ?? "",
          enabled: data.enabled,
          sort_order: data.sort_order,
        });
      } catch (loadError) {
        if (active) {
          setLoadError(
            getErrorMessage(loadError, "Unable to load footer details.")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDetails();
    return () => {
      active = false;
    };
  }, []);

  function startAdding() {
    setError("");
    setNotice("");
    setDraft({ ...defaultFooterDetails });
  }

  function startEditing() {
    if (!details) return;
    setError("");
    setNotice("");
    setDraft({ ...details });
  }

  async function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving || pendingUploads > 0) return;
    if (!draft.title.trim()) {
      setError("Enter a name before saving.");
      return;
    }
    if (!draft.description.trim()) {
      setError("Enter a description before saving.");
      return;
    }
    if (!draft.image_src.trim()) {
      setError("Add an image before saving.");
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
            description: draft.description.trim(),
            image_src: draft.image_src.trim(),
            button_label: "Contact Us",
            button_href: "/contact",
            enabled: draft.enabled,
            sort_order: draft.sort_order,
          },
          { onConflict: "slug" }
        )
        .select("slug, title, description, image_src, enabled, sort_order")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("Supabase did not return the saved footer details.");

      const saved: FooterDetails = {
        slug: data.slug,
        title: data.title ?? draft.title.trim(),
        description: data.description ?? draft.description.trim(),
        image_src: data.image_src ?? draft.image_src.trim(),
        enabled: data.enabled,
        sort_order: data.sort_order,
      };
      setDetails(saved);
      setDraft(null);
      setNotice("Footer details saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save footer details."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteDetails() {
    if (!details || saving) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const { data, error: deleteError } = await createClient()
        .from("homepage_sections")
        .delete()
        .eq("slug", details.slug)
        .select("slug")
        .maybeSingle();

      if (deleteError) throw deleteError;
      if (!data) throw new Error("The footer details were not found to delete.");

      setDetails(null);
      setDraft(null);
      setConfirmDelete(false);
      setNotice("Footer details deleted. The Partner with Prokrate banner is now hidden.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete footer details."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">Footer Details</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage the Partner with Prokrate banner displayed above the site footer.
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
          Loading footer details…
        </p>
      ) : loadError ? null : (
        <>
          <div className="flex justify-end">
            {!details && !draft ? (
              <Button type="button" onClick={startAdding}>
                Add footer details
              </Button>
            ) : null}
            {details && !draft && !confirmDelete ? (
              <Button type="button" onClick={startEditing}>
                Edit footer details
              </Button>
            ) : null}
          </div>

          {draft ? (
            <form
              onSubmit={(event) => void saveDetails(event)}
              className="grid gap-5 rounded-xl border border-[#eadfce] bg-white p-5 lg:grid-cols-[1fr_1fr]"
            >
              <div className="space-y-3">
                <h2 className="font-semibold text-[#2b2118]">
                  {details ? "Edit footer details" : "Add footer details"}
                </h2>
                <div className="space-y-1.5">
                  <Label htmlFor="footer-details-name">Name</Label>
                  <Input
                    id="footer-details-name"
                    required
                    value={draft.title}
                    onChange={(event) =>
                      setDraft({ ...draft, title: event.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="footer-details-description">Description</Label>
                  <textarea
                    id="footer-details-description"
                    required
                    className="min-h-28 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d0122d]"
                    value={draft.description}
                    onChange={(event) =>
                      setDraft({ ...draft, description: event.target.value })
                    }
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-[#2b2118]">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(event) =>
                      setDraft({ ...draft, enabled: event.target.checked })
                    }
                  />
                  Show banner on the website
                </label>
              </div>

              <div className="space-y-3">
                <MediaPicker
                  label="Banner image"
                  value={draft.image_src}
                  assignedTo="homepage-content:partner-cta"
                  bucketName="homepage-media"
                  onBusyChange={(busy) =>
                    setPendingUploads((current) =>
                      Math.max(0, current + (busy ? 1 : -1))
                    )
                  }
                  onChange={(image_src) => setDraft({ ...draft, image_src })}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saving || pendingUploads > 0}>
                    {saving ? "Saving…" : details ? "Save changes" : "Add details"}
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

          <div className="overflow-x-auto rounded-xl border border-[#eadfce] bg-white">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#faf6ef] text-xs uppercase tracking-wide text-[#6f6259]">
                <tr>
                  <th scope="col" className="px-4 py-3">Image</th>
                  <th scope="col" className="px-4 py-3">Name</th>
                  <th scope="col" className="px-4 py-3">Description</th>
                  <th scope="col" className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e7dc]">
                {details ? (
                  <tr>
                    <td className="px-4 py-3">
                      <AdminThumb src={details.image_src} alt={details.title} />
                    </td>
                    <td className="px-4 py-3 font-medium text-[#2b2118]">
                      <div>{details.title}</div>
                      <span className="mt-1 block text-xs font-normal text-zinc-500">
                        {details.enabled ? "Shown on website" : "Hidden from website"}
                      </span>
                    </td>
                    <td className="max-w-[360px] px-4 py-3 text-zinc-600">
                      <p className="line-clamp-3">{details.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={Boolean(draft) || confirmDelete || saving}
                          onClick={startEditing}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={Boolean(draft) || saving}
                          onClick={() => {
                            setError("");
                            setNotice("");
                            setConfirmDelete(true);
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-zinc-500">
                      No footer details yet. Add an image, name, and description to show the banner.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {confirmDelete ? (
            <div
              role="alertdialog"
              aria-labelledby="delete-footer-title"
              className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
            >
              <p id="delete-footer-title" className="min-w-[220px] flex-1 text-sm text-red-900">
                Delete these footer details? The Partner with Prokrate banner will be removed from the website.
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
              <Button
                type="button"
                size="sm"
                disabled={saving}
                onClick={() => void deleteDetails()}
              >
                {saving ? "Deleting…" : "Delete footer details"}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
