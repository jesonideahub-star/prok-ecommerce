"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import {
  MarcafeHeroCanvasEditor,
  type MarcafeProductImage,
} from "@/components/admin/marcafe-hero-canvas-editor";
import { Button } from "@/components/ui/button";
import {
  defaultMarcafeHeroTemplate,
  normalizeMarcafeHeroTemplate,
  type MarcafeHeroTemplate,
  type MarcafeHeroTemplateDraft,
} from "@/lib/cms/marcafe-hero";
import { createClient } from "@/lib/supabase/client";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  category: string;
  image_src: string | null;
  brands:
    | { name: string; slug: string }
    | { name: string; slug: string }[]
    | null;
};

function errorMessage(error: unknown, fallback: string) {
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

function draftFromTemplate(template: MarcafeHeroTemplate): MarcafeHeroTemplateDraft {
  const { id, created_at, updated_at, ...draft } = template;
  void id;
  void created_at;
  void updated_at;
  return {
    ...draft,
    canvas_elements: draft.canvas_elements.map((layer) => ({ ...layer })),
  };
}

function normalizeProductToken(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function MarcafeHeroTemplateManager() {
  const [templates, setTemplates] = useState<MarcafeHeroTemplate[]>([]);
  const [products, setProducts] = useState<MarcafeProductImage[]>([]);
  const [draft, setDraft] = useState<MarcafeHeroTemplateDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchTemplates = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("marcafe_hero_templates")
      .select("*")
      .order("updated_at", { ascending: false });

    if (loadError) throw loadError;
    return ((data ?? []) as Array<
      Partial<MarcafeHeroTemplate> & Record<string, unknown>
    >).map(normalizeMarcafeHeroTemplate);
  }, []);

  const fetchMarcafeProducts = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("products")
      .select("id, name, slug, category, image_src, brands(name, slug)")
      .not("image_src", "is", null)
      .order("name", { ascending: true });

    if (loadError) throw loadError;

    return ((data ?? []) as ProductRow[]).flatMap((row) => {
      const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
      const linkedToMarcafe =
        brand &&
        (normalizeProductToken(brand.slug) === "marcafe" ||
          normalizeProductToken(brand.name) === "marcafe");
      const legacyMarcafeProduct =
        !brand &&
        row.category === "coffee" &&
        normalizeProductToken(`${row.name} ${row.slug} ${row.image_src ?? ""}`).includes(
          "marcafe"
        );

      if ((!linkedToMarcafe && !legacyMarcafeProduct) || !row.image_src?.trim()) {
        return [];
      }

      return [
        {
          id: row.id,
          name: row.name,
          category: row.category,
          image_src: row.image_src,
        },
      ];
    });
  }, []);

  useEffect(() => {
    let active = true;
    void fetchTemplates()
      .then((loadedTemplates) => {
        if (active) setTemplates(loadedTemplates);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(errorMessage(loadError, "Unable to load Marcafé hero templates."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    void fetchMarcafeProducts()
      .then((loadedProducts) => {
        if (active) setProducts(loadedProducts);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setProductsError(
            errorMessage(loadError, "Unable to load Marcafé product images.")
          );
        }
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchMarcafeProducts, fetchTemplates]);

  function startAdding() {
    const source =
      templates.find((template) => template.is_active) ??
      defaultMarcafeHeroTemplate;
    setDraft({
      ...draftFromTemplate(source),
      name: `Coffee Hero ${templates.length + 1}`,
      is_active: false,
    });
    setEditingId(null);
    setError("");
    setNotice("");
  }

  function updateDraft(
    update: (current: MarcafeHeroTemplateDraft) => MarcafeHeroTemplateDraft
  ) {
    setDraft((current) => (current ? update(current) : current));
  }

  async function saveTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || imageBusy) return;
    if (!draft.name.trim() || !draft.title.trim()) {
      setError("Enter a template name and hero title before saving.");
      return;
    }
    if (
      draft.canvas_elements.some(
        (layer) => layer.type === "image" && layer.visible && !layer.src.trim()
      )
    ) {
      setError("Choose an image for each visible image layer or hide/delete that layer.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    const imageLayers = draft.canvas_elements.filter(
      (layer) => layer.type === "image"
    );
    const leftImage = imageLayers[0];
    const rightImage = imageLayers[1];
    const values: MarcafeHeroTemplateDraft & { updated_at: string } = {
      ...draft,
      name: draft.name.trim(),
      eyebrow: draft.eyebrow.trim(),
      title: draft.title.trim(),
      description: draft.description.trim(),
      canvas_elements: draft.canvas_elements,
      left_image_src: leftImage?.src ?? "",
      left_image_alt: leftImage?.alt ?? "",
      left_x: leftImage?.x ?? draft.left_x,
      left_y: leftImage?.y ?? draft.left_y,
      left_width: leftImage?.width ?? draft.left_width,
      left_height: leftImage?.height ?? draft.left_height,
      right_image_src: rightImage?.src ?? "",
      right_image_alt: rightImage?.alt ?? "",
      right_x: rightImage?.x ?? draft.right_x,
      right_y: rightImage?.y ?? draft.right_y,
      right_width: rightImage?.width ?? draft.right_width,
      right_height: rightImage?.height ?? draft.right_height,
      updated_at: new Date().toISOString(),
    };

    try {
      const supabase = createClient();
      const result = editingId
        ? await supabase
            .from("marcafe_hero_templates")
            .update(values)
            .eq("id", editingId)
            .select("*")
            .single()
        : await supabase
            .from("marcafe_hero_templates")
            .insert(values)
            .select("*")
            .single();

      if (result.error) throw result.error;
      if (!result.data) throw new Error("Supabase did not return the saved template.");

      const saved = normalizeMarcafeHeroTemplate(
        result.data as Partial<MarcafeHeroTemplate> & Record<string, unknown>
      );
      setTemplates((current) =>
        [saved, ...current.filter((template) => template.id !== saved.id)].sort(
          (left, right) => right.updated_at.localeCompare(left.updated_at)
        )
      );
      setDraft(null);
      setEditingId(null);
      setNotice(`"${saved.name}" ${editingId ? "updated" : "created"}.`);
    } catch (saveError) {
      setError(errorMessage(saveError, "Unable to save this hero template."));
    } finally {
      setSaving(false);
    }
  }

  async function activateTemplate(template: MarcafeHeroTemplate) {
    if (template.is_active) return;
    setActivatingId(template.id);
    setError("");
    setNotice("");

    const previous = templates.find((item) => item.is_active);
    try {
      const supabase = createClient();
      const { error: deactivateError } = await supabase
        .from("marcafe_hero_templates")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("is_active", true);
      if (deactivateError) throw deactivateError;

      const { error: activateError } = await supabase
        .from("marcafe_hero_templates")
        .update({ is_active: true, updated_at: new Date().toISOString() })
        .eq("id", template.id);

      if (activateError) {
        if (previous) {
          const { error: restoreError } = await supabase
            .from("marcafe_hero_templates")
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
      setNotice(`"${template.name}" is now live on the Coffee page.`);
    } catch (activationError) {
      setError(errorMessage(activationError, "Unable to activate this hero template."));
    } finally {
      setActivatingId(null);
    }
  }

  async function deleteTemplate(template: MarcafeHeroTemplate) {
    if (!window.confirm(`Delete the "${template.name}" hero template?`)) return;
    setDeletingId(template.id);
    setError("");
    setNotice("");

    try {
      const { error: deleteError } = await createClient()
        .from("marcafe_hero_templates")
        .delete()
        .eq("id", template.id);
      if (deleteError) throw deleteError;
      setTemplates((current) => current.filter((item) => item.id !== template.id));
      setNotice(
        template.is_active
          ? `"${template.name}" was deleted. The Coffee page is using its default hero until another template is activated.`
          : `"${template.name}" was deleted.`
      );
    } catch (deleteError) {
      setError(errorMessage(deleteError, "Unable to delete this hero template."));
    } finally {
      setDeletingId(null);
    }
  }

  function editTemplate(template: MarcafeHeroTemplate) {
    setDraft(draftFromTemplate(template));
    setEditingId(template.id);
    setError("");
    setNotice("");
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#2b2118]">Coffee hero templates</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Build the hero like a design workspace: use Marcafé product assets, arrange layers, and adjust each element.
          </p>
        </div>
        <Button
          type="button"
          disabled={loading || Boolean(error && !templates.length) || Boolean(draft)}
          onClick={startAdding}
        >
          Create template
        </Button>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
        </p>
      ) : null}
      {loading ? (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          Loading Coffee hero templates…
        </p>
      ) : null}

      {draft ? (
        <form
          key={editingId ?? "new"}
          onSubmit={(event) => void saveTemplate(event)}
          className="space-y-4 rounded-xl border border-[#d1d1d1] bg-white p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[#2b2118]">
                {editingId ? "Edit hero template" : "Create hero template"}
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                Drag layers to move them, resize from the corner, and use the layer panel to organize the design.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setDraft(null);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
          </div>

          <MarcafeHeroCanvasEditor
            draft={draft}
            onUpdate={updateDraft}
            products={products}
            productsLoading={productsLoading}
            productsError={productsError}
            imageBusy={imageBusy}
            onImageBusyChange={setImageBusy}
          />

          <Button type="submit" disabled={saving || imageBusy}>
            {saving ? "Saving…" : editingId ? "Save changes" : "Create template"}
          </Button>
        </form>
      ) : null}

      {!loading && templates.length ? (
        <div className="space-y-3">
          {templates.map((template) => {
            const previewImage =
              template.canvas_elements.find(
                (layer) => layer.type === "image" && layer.visible && layer.src
              );
            return (
              <article
                key={template.id}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-[#eadfce] bg-white p-4"
              >
                <AdminThumb
                  src={
                    previewImage?.type === "image"
                      ? previewImage.src
                      : template.right_image_src || template.left_image_src
                  }
                  alt={
                    previewImage?.type === "image"
                      ? previewImage.alt
                      : template.title
                  }
                />
                <div className="min-w-[180px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#2b2118]">{template.name}</h3>
                    {template.is_active ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                        Live
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-zinc-500">{template.title}</p>
                  <p className="mt-1 line-clamp-1 text-xs text-zinc-400">
                    {template.description}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!template.is_active ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(draft) || Boolean(activatingId) || Boolean(deletingId)}
                      onClick={() => void activateTemplate(template)}
                    >
                      {activatingId === template.id ? "Publishing…" : "Set live"}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={Boolean(draft) || Boolean(activatingId) || deletingId === template.id}
                    onClick={() => editTemplate(template)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={Boolean(draft) || Boolean(activatingId) || deletingId === template.id}
                    onClick={() => void deleteTemplate(template)}
                  >
                    {deletingId === template.id ? "Deleting…" : "Delete"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : !loading && !templates.length ? (
        <p className="rounded-xl border border-dashed border-[#e7c6cc] bg-white px-4 py-8 text-center text-sm text-[#81666b]">
          No hero templates found. Create one to customize the Coffee page banner.
        </p>
      ) : null}
    </section>
  );
}
