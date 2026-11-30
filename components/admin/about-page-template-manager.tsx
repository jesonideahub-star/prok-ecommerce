"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { AboutPageCanvasEditor } from "@/components/admin/about-page-canvas-editor";
import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  defaultAboutPageContent,
  normalizeAboutPageContent,
  type AboutPageContent,
  type AboutPageTemplate,
  type AboutPageTemplateDraft,
} from "@/lib/cms/about-page";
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

function cloneContent(content: AboutPageContent): AboutPageContent {
  return {
    theme: { ...content.theme },
    hero: {
      ...content.hero,
      canvasElements: content.hero.canvasElements.map((layer) => ({ ...layer })),
    },
    company: { ...content.company },
    essentials: {
      ...content.essentials,
      items: content.essentials.items.map((item) => ({ ...item })),
    },
    mission: { ...content.mission, items: [...content.mission.items] },
    objectives: { ...content.objectives, items: [...content.objectives.items] },
    featureImage: { ...content.featureImage },
    footer: { ...content.footer },
  };
}

function templateDraft(template: AboutPageTemplate): AboutPageTemplateDraft {
  return {
    name: template.name,
    content: cloneContent(template.content),
    is_active: false,
  };
}

function TextArrayEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label>{label}</Label>
        <Button type="button" size="sm" variant="outline" onClick={() => onChange([...value, ""])}>
          Add item
        </Button>
      </div>
      {value.map((item, index) => (
        <div key={index} className="flex items-start gap-2">
          <textarea
            value={item}
            onChange={(event) =>
              onChange(value.map((current, currentIndex) =>
                currentIndex === index ? event.target.value : current
              ))
            }
            rows={2}
            aria-label={`${label} item ${index + 1}`}
            className="min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <Button
            type="button"
            size="sm"
            variant="destructive"
            aria-label={`Remove ${label} item ${index + 1}`}
            onClick={() => onChange(value.filter((_, currentIndex) => currentIndex !== index))}
          >
            Remove
          </Button>
        </div>
      ))}
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function ImageFields({
  title,
  src,
  alt,
  assignedTo,
  onSrcChange,
  onAltChange,
  onImageBusyChange,
}: {
  title: string;
  src: string;
  alt: string;
  assignedTo: string;
  onSrcChange: (src: string) => void;
  onAltChange: (alt: string) => void;
  onImageBusyChange: (busy: boolean) => void;
}) {
  return (
    <div className="space-y-3">
      <MediaPicker
        label={title}
        value={src}
        assignedTo={assignedTo}
        onChange={onSrcChange}
        onBusyChange={onImageBusyChange}
      />
      <TextField
        id={`${assignedTo}-image-alt`}
        label="Image description"
        value={alt}
        onChange={onAltChange}
      />
    </div>
  );
}

export function AboutPageTemplateManager() {
  const router = useRouter();
  const [templates, setTemplates] = useState<AboutPageTemplate[]>([]);
  const [draft, setDraft] = useState<AboutPageTemplateDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTemplates = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("about_page_templates")
      .select("*")
      .order("updated_at", { ascending: false });

    if (loadError) throw loadError;
    return (data ?? []).map((row) => {
      const record = row as Record<string, unknown>;
      return {
        id: typeof record.id === "string" ? record.id : "",
        name: typeof record.name === "string" ? record.name : "About Us",
        content: normalizeAboutPageContent(record.content),
        is_active: record.is_active === true,
        created_at: typeof record.created_at === "string" ? record.created_at : "",
        updated_at: typeof record.updated_at === "string" ? record.updated_at : "",
      };
    });
  }, []);

  useEffect(() => {
    let active = true;
    void loadTemplates()
      .then((loaded) => {
        if (active) setTemplates(loaded);
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError, "Unable to load About Us templates."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadTemplates]);

  function updateContent(update: (content: AboutPageContent) => AboutPageContent) {
    setDraft((current) =>
      current ? { ...current, content: update(current.content) } : current
    );
  }

  function startCreating() {
    const live = templates.find((template) => template.is_active);
    setDraft({
      name: `About Us ${templates.length + 1}`,
      content: cloneContent(live?.content ?? defaultAboutPageContent),
      is_active: false,
    });
    setEditingId(null);
    setError("");
    setNotice("");
  }

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || imageBusy) return;
    if (!draft.name.trim()) {
      setError("Enter a name for this About Us template.");
      return;
    }
    if (
      draft.content.hero.canvasElements.some(
        (layer) => layer.type === "image" && layer.visible && !layer.src.trim()
      )
    ) {
      setError("Choose an image for every visible image layer, or hide/delete that layer.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const values = {
        name: draft.name.trim(),
        content: draft.content,
        updated_at: new Date().toISOString(),
      };
      const supabase = createClient();
      const result = editingId
        ? await supabase
            .from("about_page_templates")
            .update(values)
            .eq("id", editingId)
            .select("*")
            .single()
        : await supabase
            .from("about_page_templates")
            .insert(values)
            .select("*")
            .single();

      if (result.error) throw result.error;
      if (!result.data) throw new Error("Supabase did not return the saved template.");

      const row = result.data as Record<string, unknown>;
      const saved: AboutPageTemplate = {
        id: String(row.id),
        name: String(row.name),
        content: normalizeAboutPageContent(row.content),
        is_active: row.is_active === true,
        created_at: typeof row.created_at === "string" ? row.created_at : "",
        updated_at: typeof row.updated_at === "string" ? row.updated_at : "",
      };
      setTemplates((current) =>
        [saved, ...current.filter((template) => template.id !== saved.id)].sort(
          (left, right) => right.updated_at.localeCompare(left.updated_at)
        )
      );
      setDraft(null);
      setEditingId(null);
      setNotice(`"${saved.name}" ${editingId ? "updated" : "created"}.`);
      router.refresh();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save this About Us template."));
    } finally {
      setSaving(false);
    }
  }

  async function setLive(template: AboutPageTemplate) {
    if (template.is_active) return;
    const previous = templates.find((item) => item.is_active);
    setBusyId(template.id);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const { error: deactivateError } = await supabase
        .from("about_page_templates")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("is_active", true);
      if (deactivateError) throw deactivateError;

      const { error: activateError } = await supabase
        .from("about_page_templates")
        .update({ is_active: true, updated_at: new Date().toISOString() })
        .eq("id", template.id);
      if (activateError) {
        if (previous) {
          const { error: restoreError } = await supabase
            .from("about_page_templates")
            .update({ is_active: true, updated_at: new Date().toISOString() })
            .eq("id", previous.id);
          if (restoreError) {
            throw new Error(
              `${activateError.message} The previous live template could not be restored: ${restoreError.message}`
            );
          }
        }
        throw activateError;
      }

      setTemplates((current) =>
        current.map((item) => ({ ...item, is_active: item.id === template.id }))
      );
      setNotice(`"${template.name}" is now live on the About Us page.`);
      router.refresh();
    } catch (activationError) {
      setError(getErrorMessage(activationError, "Unable to publish this template."));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteTemplate(template: AboutPageTemplate) {
    if (!window.confirm(`Delete the "${template.name}" About Us template?`)) return;
    setBusyId(template.id);
    setError("");
    setNotice("");
    try {
      const { error: deleteError } = await createClient()
        .from("about_page_templates")
        .delete()
        .eq("id", template.id);
      if (deleteError) throw deleteError;
      setTemplates((current) => current.filter((item) => item.id !== template.id));
      setNotice(
        template.is_active
          ? `"${template.name}" was deleted. The About Us page is showing its default content.`
          : `"${template.name}" was deleted.`
      );
      router.refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete this template."));
    } finally {
      setBusyId(null);
    }
  }

  function editTemplate(template: AboutPageTemplate) {
    setDraft(templateDraft(template));
    setEditingId(template.id);
    setError("");
    setNotice("");
  }

  return (
    <main className="mx-auto max-w-[1400px] space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#35151c]">About Us Page</h1>
          <p className="mt-1 max-w-3xl text-sm text-[#81666b]">
            Manage the page copy, images, colors, and reusable page templates. Drag and resize hero layers on the canvas.
          </p>
        </div>
        <Button type="button" disabled={loading || Boolean(draft)} onClick={startCreating}>
          Create template
        </Button>
      </header>

      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p> : null}
      {loading ? <p role="status" className="rounded-xl border bg-white p-5 text-sm text-zinc-500">Loading About Us templates…</p> : null}

      {draft ? (
        <form
          key={editingId ?? "new"}
          onSubmit={(event) => void saveTemplate(event)}
          className="space-y-5 rounded-xl border border-[#ead4d8] bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <TextField
              id="about-template-name"
              label="Template name"
              value={draft.name}
              onChange={(name) => setDraft({ ...draft, name })}
            />
            <Button type="button" variant="outline" onClick={() => { setDraft(null); setEditingId(null); }}>
              Cancel
            </Button>
          </div>

          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-[#35151c]">Hero canvas</h2>
              <p className="text-xs text-[#81666b]">Select a layer to edit its text, font, color, image, position, size, rotation, or opacity.</p>
            </div>
            <AboutPageCanvasEditor
              content={draft.content}
              onChange={(content) => setDraft({ ...draft, content })}
              onImageBusyChange={setImageBusy}
            />
            <TextField
              id="about-hero-image-alt"
              label="Hero background image description"
              value={draft.content.hero.backgroundImageAlt}
              onChange={(backgroundImageAlt) =>
                updateContent((content) => ({
                  ...content,
                  hero: { ...content.hero, backgroundImageAlt },
                }))
              }
            />
          </section>

          <section className="space-y-4 rounded-lg border border-[#ead4d8] bg-[#fffafb] p-4">
            <h2 className="font-semibold text-[#35151c]">Page colors</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {([
                ["pageBackground", "Page background"],
                ["textColor", "Text"],
                ["accentColor", "Accent"],
                ["cardBackground", "Cards"],
                ["lineColor", "Lines"],
              ] as const).map(([key, label]) => (
                <label key={key} className="space-y-1 text-xs text-[#654c51]">
                  <span>{label}</span>
                  <Input
                    type="color"
                    value={draft.content.theme[key]}
                    onChange={(event) =>
                      updateContent((content) => ({
                        ...content,
                        theme: { ...content.theme, [key]: event.target.value },
                      }))
                    }
                    className="h-10 cursor-pointer p-1"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <details open className="space-y-4 rounded-lg border border-[#ead4d8] p-4">
              <summary className="cursor-pointer font-semibold text-[#35151c]">Company section</summary>
              <div className="space-y-4 pt-2">
                <TextField id="about-company-label" label="Section label" value={draft.content.company.label} onChange={(label) => updateContent((content) => ({ ...content, company: { ...content.company, label } }))} />
                <TextField id="about-company-title" label="Title" value={draft.content.company.title} onChange={(title) => updateContent((content) => ({ ...content, company: { ...content.company, title } }))} />
                <div className="space-y-2">
                  <Label htmlFor="about-company-body">Text</Label>
                  <textarea id="about-company-body" rows={5} value={draft.content.company.body} onChange={(event) => updateContent((content) => ({ ...content, company: { ...content.company, body: event.target.value } }))} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
                </div>
                <ImageFields title="Company image" src={draft.content.company.image} alt={draft.content.company.imageAlt} assignedTo="about-us-company" onSrcChange={(image) => updateContent((content) => ({ ...content, company: { ...content.company, image } }))} onAltChange={(imageAlt) => updateContent((content) => ({ ...content, company: { ...content.company, imageAlt } }))} onImageBusyChange={setImageBusy} />
              </div>
            </details>

            <details open className="space-y-4 rounded-lg border border-[#ead4d8] p-4">
              <summary className="cursor-pointer font-semibold text-[#35151c]">Coffee essentials section</summary>
              <div className="space-y-4 pt-2">
                <TextField id="about-essentials-label" label="Section label" value={draft.content.essentials.label} onChange={(label) => updateContent((content) => ({ ...content, essentials: { ...content.essentials, label } }))} />
                <div className="space-y-2">
                  <Label htmlFor="about-essentials-description">Description</Label>
                  <textarea id="about-essentials-description" rows={3} value={draft.content.essentials.description} onChange={(event) => updateContent((content) => ({ ...content, essentials: { ...content.essentials, description: event.target.value } }))} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Label>Links and icons</Label>
                    <Button type="button" size="sm" variant="outline" onClick={() => updateContent((content) => ({ ...content, essentials: { ...content.essentials, items: [...content.essentials.items, { label: "New item", href: "/", icon: "coffee" }] } }))}>Add link</Button>
                  </div>
                  {draft.content.essentials.items.map((item, index) => (
                    <div key={`${index}-${item.label}`} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_1fr_150px_auto]">
                      <Input aria-label={`Link ${index + 1} label`} value={item.label} onChange={(event) => updateContent((content) => ({ ...content, essentials: { ...content.essentials, items: content.essentials.items.map((entry, itemIndex) => itemIndex === index ? { ...entry, label: event.target.value } : entry) } }))} />
                      <Input aria-label={`Link ${index + 1} destination`} value={item.href} onChange={(event) => updateContent((content) => ({ ...content, essentials: { ...content.essentials, items: content.essentials.items.map((entry, itemIndex) => itemIndex === index ? { ...entry, href: event.target.value } : entry) } }))} />
                      <select aria-label={`Link ${index + 1} icon`} value={item.icon} onChange={(event) => updateContent((content) => ({ ...content, essentials: { ...content.essentials, items: content.essentials.items.map((entry, itemIndex) => itemIndex === index ? { ...entry, icon: event.target.value } : entry) } }))} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
                        <option value="coffee">Coffee</option><option value="wrench">Wrench</option><option value="package">Package</option><option value="utensils">Utensils</option><option value="shopping-bag">Shopping bag</option><option value="graduation">Graduation</option>
                      </select>
                      <Button type="button" size="sm" variant="destructive" onClick={() => updateContent((content) => ({ ...content, essentials: { ...content.essentials, items: content.essentials.items.filter((_, itemIndex) => itemIndex !== index) } }))}>Remove</Button>
                    </div>
                  ))}
                </div>
              </div>
            </details>

            <details open className="space-y-4 rounded-lg border border-[#ead4d8] p-4">
              <summary className="cursor-pointer font-semibold text-[#35151c]">Mission and objectives</summary>
              <div className="space-y-5 pt-2">
                <TextField id="about-mission-label" label="Mission heading" value={draft.content.mission.label} onChange={(label) => updateContent((content) => ({ ...content, mission: { ...content.mission, label } }))} />
                <TextArrayEditor label="Mission points" value={draft.content.mission.items} onChange={(items) => updateContent((content) => ({ ...content, mission: { ...content.mission, items } }))} />
                <TextField id="about-objectives-label" label="Objectives heading" value={draft.content.objectives.label} onChange={(label) => updateContent((content) => ({ ...content, objectives: { ...content.objectives, label } }))} />
                <TextArrayEditor label="Objectives" value={draft.content.objectives.items} onChange={(items) => updateContent((content) => ({ ...content, objectives: { ...content.objectives, items } }))} />
              </div>
            </details>

            <div className="space-y-5 rounded-lg border border-[#ead4d8] p-4">
              <h2 className="font-semibold text-[#35151c]">Feature image and footer</h2>
              <ImageFields title="Feature image" src={draft.content.featureImage.src} alt={draft.content.featureImage.alt} assignedTo="about-us-feature" onSrcChange={(src) => updateContent((content) => ({ ...content, featureImage: { ...content.featureImage, src } }))} onAltChange={(alt) => updateContent((content) => ({ ...content, featureImage: { ...content.featureImage, alt } }))} onImageBusyChange={setImageBusy} />
              <ImageFields title="Footer logo" src={draft.content.footer.logoImage} alt={draft.content.footer.logoImageAlt} assignedTo="about-us-footer-logo" onSrcChange={(logoImage) => updateContent((content) => ({ ...content, footer: { ...content.footer, logoImage } }))} onAltChange={(logoImageAlt) => updateContent((content) => ({ ...content, footer: { ...content.footer, logoImageAlt } }))} onImageBusyChange={setImageBusy} />
              <TextField id="about-footer-statement" label="Footer statement" value={draft.content.footer.statement} onChange={(statement) => updateContent((content) => ({ ...content, footer: { ...content.footer, statement } }))} />
              <TextField id="about-footer-tagline" label="Footer tagline" value={draft.content.footer.tagline} onChange={(tagline) => updateContent((content) => ({ ...content, footer: { ...content.footer, tagline } }))} />
            </div>
          </section>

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
              <AdminThumb src={template.content.hero.backgroundImage} alt={template.content.hero.backgroundImageAlt || template.name} />
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-[#35151c]">{template.name}</h3>
                  {template.is_active ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Live</span> : null}
                </div>
                <p className="mt-1 line-clamp-1 text-sm text-zinc-500">{template.content.company.title}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!template.is_active ? <Button type="button" size="sm" variant="outline" disabled={Boolean(draft) || Boolean(busyId)} onClick={() => void setLive(template)}>{busyId === template.id ? "Publishing…" : "Set live"}</Button> : null}
                <Button type="button" size="sm" variant="outline" disabled={Boolean(draft) || Boolean(busyId)} onClick={() => editTemplate(template)}>Edit</Button>
                <Button type="button" size="sm" variant="destructive" disabled={Boolean(draft) || Boolean(busyId)} onClick={() => void deleteTemplate(template)}>{busyId === template.id ? "Working…" : "Delete"}</Button>
              </div>
            </article>
          ))}
        </section>
      ) : !loading && !templates.length ? (
        <p className="rounded-xl border border-dashed border-[#e7c6cc] bg-white px-4 py-8 text-center text-sm text-[#81666b]">
          No About Us templates yet. Create one to manage the live page content.
        </p>
      ) : null}
    </main>
  );
}
