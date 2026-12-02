"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { AboutPageCanvasEditor } from "@/components/admin/about-page-canvas-editor";
import { AdminThumb } from "@/components/admin/admin-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  defaultPageHeroContent,
  fromAboutEditorContent,
  normalizePageHeroContent,
  pageHeroDraft,
  pageHeroLabel,
  toAboutEditorContent,
  type PageHeroContent,
  type PageHeroSlug,
  type PageHeroTemplate,
  type PageHeroTemplateDraft,
} from "@/lib/cms/page-hero";
import { createClient } from "@/lib/supabase/client";

function getErrorMessage(error: unknown, fallback: string) {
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

export function PageHeroTemplateManager({
  pageSlug,
}: {
  pageSlug: PageHeroSlug;
}) {
  const router = useRouter();
  const pageLabel = pageHeroLabel(pageSlug);
  const [templates, setTemplates] = useState<PageHeroTemplate[]>([]);
  const [draft, setDraft] = useState<PageHeroTemplateDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [flavourImages, setFlavourImages] = useState<
    { name: string; src: string }[]
  >([]);
  const [loadingFlavourImages, setLoadingFlavourImages] = useState(
    pageSlug === "flavours"
  );
  const [flavourImagesError, setFlavourImagesError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTemplates = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("page_hero_templates")
      .select("id, page_slug, name, content, is_active, created_at, updated_at")
      .eq("page_slug", pageSlug)
      .order("updated_at", { ascending: false });
    if (loadError) throw loadError;
    return (data ?? []).map((row) => {
      const record = row as Record<string, unknown>;
      return {
        id: String(record.id),
        page_slug: pageSlug,
        name: typeof record.name === "string" ? record.name : `${pageLabel} hero`,
        content: normalizePageHeroContent(record.content, pageSlug),
        is_active: record.is_active === true,
        created_at: typeof record.created_at === "string" ? record.created_at : "",
        updated_at: typeof record.updated_at === "string" ? record.updated_at : "",
      };
    });
  }, [pageLabel, pageSlug]);

  useEffect(() => {
    let active = true;
    void loadTemplates()
      .then((loaded) => {
        if (active) setTemplates(loaded);
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError, `Unable to load ${pageLabel} hero templates.`));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadTemplates, pageLabel]);

  useEffect(() => {
    if (pageSlug !== "flavours") return;
    let active = true;

    async function loadFlavourImages() {
      try {
        const { data, error: loadError } = await createClient()
          .from("products")
          .select("name, image_src")
          .eq("category", "flavour")
          .not("image_src", "is", null)
          .order("name", { ascending: true });

        if (loadError) throw loadError;
        if (!active) return;

        setFlavourImages(
          (data ?? []).flatMap((product) =>
            typeof product.name === "string" &&
            typeof product.image_src === "string" &&
            product.image_src.trim()
              ? [{ name: product.name, src: product.image_src }]
              : []
          )
        );
      } catch (loadError) {
        if (active) {
          setFlavourImagesError(
            getErrorMessage(loadError, "Unable to load flavour product images.")
          );
        }
      } finally {
        if (active) setLoadingFlavourImages(false);
      }
    }

    void loadFlavourImages();
    return () => {
      active = false;
    };
  }, [pageSlug]);

  function startCreating() {
    const current = templates.find((template) => template.is_active);
    setDraft({
      page_slug: pageSlug,
      name: `${pageLabel} Hero ${templates.length + 1}`,
      content: current
        ? {
            ...current.content,
            canvasElements: current.content.canvasElements.map((layer) => ({ ...layer })),
          }
        : defaultPageHeroContent(pageSlug),
      is_active: false,
    });
    setEditingId(null);
    setError("");
    setNotice("");
  }

  function updateContent(update: (content: PageHeroContent) => PageHeroContent) {
    setDraft((current) => current
      ? { ...current, content: update(current.content) }
      : current
    );
  }

  function updateCanvas(editorContent: ReturnType<typeof toAboutEditorContent>) {
    updateContent(() => fromAboutEditorContent(editorContent));
  }

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || imageBusy) return;
    if (!draft.name.trim()) {
      setError("Enter a name for this hero template.");
      return;
    }
    if (draft.content.canvasElements.some(
      (layer) => layer.type === "image" && layer.visible && !layer.src.trim()
    )) {
      setError("Choose an image for every visible image layer, or hide/delete that layer.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const editingLiveTemplate = templates.some(
        (template) => template.id === editingId && template.is_active
      );
      const values = {
        page_slug: pageSlug,
        name: draft.name.trim(),
        content: draft.content,
        is_active: false,
        updated_at: new Date().toISOString(),
      };
      const supabase = createClient();
      const result = editingId && !editingLiveTemplate
        ? await supabase
            .from("page_hero_templates")
            .update(values)
            .eq("id", editingId)
            .select("id, page_slug, name, content, is_active, created_at, updated_at")
            .single()
        : await supabase
            .from("page_hero_templates")
            .insert(values)
            .select("id, page_slug, name, content, is_active, created_at, updated_at")
            .single();
      if (result.error) throw result.error;
      if (!result.data) throw new Error("Supabase did not return the saved template.");

      const record = result.data as Record<string, unknown>;
      const saved: PageHeroTemplate = {
        id: String(record.id),
        page_slug: pageSlug,
        name: String(record.name),
        content: normalizePageHeroContent(record.content, pageSlug),
        is_active: record.is_active === true,
        created_at: typeof record.created_at === "string" ? record.created_at : "",
        updated_at: typeof record.updated_at === "string" ? record.updated_at : "",
      };
      setTemplates((current) =>
        [saved, ...current.filter((template) => template.id !== saved.id)].sort(
          (left, right) => right.updated_at.localeCompare(left.updated_at)
        )
      );
      setDraft(null);
      setEditingId(null);
      setNotice(
        editingLiveTemplate
          ? `"${saved.name}" saved as a draft. Set it live to update the public hero.`
          : `"${saved.name}" ${editingId ? "updated" : "created"}.`
      );
      router.refresh();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save this hero template."));
    } finally {
      setSaving(false);
    }
  }

  async function publish(template: PageHeroTemplate) {
    if (template.is_active) return;
    const previous = templates.find((item) => item.is_active);
    setBusyId(template.id);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const { error: deactivateError } = await supabase
        .from("page_hero_templates")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("page_slug", pageSlug)
        .eq("is_active", true);
      if (deactivateError) throw deactivateError;

      const { error: activateError } = await supabase
        .from("page_hero_templates")
        .update({ is_active: true, updated_at: new Date().toISOString() })
        .eq("id", template.id);
      if (activateError) {
        if (previous) {
          const { error: restoreError } = await supabase
            .from("page_hero_templates")
            .update({ is_active: true, updated_at: new Date().toISOString() })
            .eq("id", previous.id);
          if (restoreError) {
            throw new Error(`${activateError.message} The previous live template could not be restored: ${restoreError.message}`);
          }
        }
        throw activateError;
      }

      setTemplates((current) =>
        current.map((item) => ({ ...item, is_active: item.id === template.id }))
      );
      setNotice(`"${template.name}" is live on the ${pageLabel} page.`);
      router.refresh();
    } catch (publishError) {
      setError(getErrorMessage(publishError, "Unable to publish this hero template."));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteTemplate(template: PageHeroTemplate) {
    if (template.is_active) {
      setError("Publish another template before deleting the live hero.");
      return;
    }
    if (!window.confirm(`Delete "${template.name}" from the ${pageLabel} page?`)) return;
    setBusyId(template.id);
    setError("");
    setNotice("");
    try {
      const { error: deleteError } = await createClient()
        .from("page_hero_templates")
        .delete()
        .eq("id", template.id);
      if (deleteError) throw deleteError;
      setTemplates((current) => current.filter((item) => item.id !== template.id));
      setNotice(
        template.is_active
          ? `"${template.name}" was deleted. The page now shows its built-in hero.`
          : `"${template.name}" was deleted.`
      );
      router.refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete this hero template."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="mx-auto max-w-[1400px] space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#35151c]">{pageLabel} Hero Templates</h1>
          <p className="mt-1 max-w-3xl text-sm text-[#81666b]">
            Edit and save drafts freely. The public hero changes only when you choose Set live.
          </p>
        </div>
        <Button type="button" disabled={loading || Boolean(draft)} onClick={startCreating}>
          Create template
        </Button>
      </header>

      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p> : null}
      {loading ? <p role="status" className="rounded-xl border bg-white p-5 text-sm text-zinc-500">Loading {pageLabel} hero templates…</p> : null}

      {draft ? (
        <form
          key={editingId ?? "new"}
          onSubmit={(event) => void saveTemplate(event)}
          className="space-y-5 rounded-xl border border-[#ead4d8] bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[220px] flex-1 space-y-2">
              <Label htmlFor="page-hero-template-name">Template name</Label>
              <Input
                id="page-hero-template-name"
                required
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </div>
            <Button type="button" variant="outline" onClick={() => { setDraft(null); setEditingId(null); }}>
              Cancel
            </Button>
          </div>

          <AboutPageCanvasEditor
            content={toAboutEditorContent(draft.content)}
            onChange={updateCanvas}
            onImageBusyChange={setImageBusy}
            assignedTo={pageSlug}
            defaultImageAlt={`${pageLabel} hero image`}
            backgroundImageBucketName={
              pageSlug === "training" ? "homepage-media" : undefined
            }
            imageOptions={flavourImages}
            imageOptionsError={flavourImagesError}
            imageOptionsLoading={loadingFlavourImages}
            showImageOptions={pageSlug === "flavours"}
            forceImageContain={pageSlug === "flavours"}
          />
          <div className="grid gap-4 rounded-lg border border-[#ead4d8] bg-[#fffafb] p-4 sm:grid-cols-3">
            {([
              ["backgroundColor", "Canvas background"],
              ["textColor", "Default text"],
              ["accentColor", "Accent"],
            ] as const).map(([key, label]) => (
              <label key={key} className="space-y-1 text-xs text-[#654c51]">
                <span>{label}</span>
                <Input
                  type="color"
                  value={draft.content[key]}
                  onChange={(event) => updateContent((content) => ({
                    ...content,
                    [key]: event.target.value,
                  }))}
                  className="h-10 cursor-pointer p-1"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving || imageBusy}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Create template"}
            </Button>
          </div>
        </form>
      ) : null}

      {!loading && templates.length ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#35151c]">Saved templates</h2>
          {templates.map((template) => (
            <article key={template.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-[#ead4d8] bg-white p-4">
              <AdminThumb src={template.content.backgroundImage} alt={template.content.backgroundImageAlt || template.name} />
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-[#35151c]">{template.name}</h3>
                  {template.is_active ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Live</span> : null}
                </div>
                <p className="mt-1 line-clamp-1 text-sm text-zinc-500">{template.content.canvasElements.find((layer) => layer.type === "text")?.content ?? pageLabel}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!template.is_active ? <Button type="button" size="sm" variant="outline" disabled={Boolean(draft) || Boolean(busyId)} onClick={() => void publish(template)}>{busyId === template.id ? "Publishing…" : "Set live"}</Button> : null}
                <Button type="button" size="sm" variant="outline" disabled={Boolean(draft) || Boolean(busyId)} onClick={() => {
                  const editDraft = pageHeroDraft(template);
                  if (template.is_active) {
                    editDraft.name = `${template.name} (Draft)`;
                  }
                  setDraft(editDraft);
                  setEditingId(template.id);
                  setError("");
                  setNotice("");
                }}>Edit</Button>
                <Button type="button" size="sm" variant="destructive" disabled={template.is_active || Boolean(draft) || Boolean(busyId)} onClick={() => void deleteTemplate(template)}>{busyId === template.id ? "Working…" : "Delete"}</Button>
              </div>
              {template.is_active ? (
                <p className="basis-full text-xs text-zinc-500">
                  This live template cannot be deleted. Set another template live first.
                </p>
              ) : null}
            </article>
          ))}
        </section>
      ) : !loading && !templates.length ? (
        <p className="rounded-xl border border-dashed border-[#e7c6cc] bg-white px-4 py-8 text-center text-sm text-[#81666b]">
          No {pageLabel} hero templates yet.
        </p>
      ) : null}
    </main>
  );
}
