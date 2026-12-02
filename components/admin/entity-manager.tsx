"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/admin/utils";
import { createClient } from "@/lib/supabase/client";

export type Field = {
  name: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "number"
    | "checkbox"
    | "select"
    | "image"
    | "database-image"
    | "date";
  options?: { value: string; label: string }[];
  hint?: string;
};

const brandLogoFallbacks: Record<string, string> = {
  "catcher gourmet": "/images/brand-catcher-official.png",
  casadio: "/images/brand-casadio-official.png",
  "eureka 1920": "/images/brand-eureka-official.png",
  slayer: "/images/brand-slayer-official.png",
  "la nuova era": "/images/brand-lanuovaera-official.png",
  marcafé: "/images/marcafe-logo.png",
  "puly caff": "/images/brand-pulycaff-official.png",
  didiesse: "/images/brand-didiesse-official.png",
  beobe: "/images/brand-beobe.png",
  wega: "/images/brand-wega.png",
  "orsa drinks": "/images/brand-orsa-drinks.png",
  "torq blender": "/images/brand-torq.png",
};

function brandLogoFallback(name: unknown) {
  return brandLogoFallbacks[String(name ?? "").trim().toLowerCase()];
}

function brandIdentity(value: unknown) {
  const identity = slugify(String(value ?? "")).replace(/-/g, "");
  return identity === "dediese" ? "didiesse" : identity;
}

export function EntityManager({
  table,
  title,
  description,
  fields,
  assignedTo,
  defaults,
  singularLabel,
  showStatus = true,
  labelKey = "title",
  extraPrepare,
}: {
  table: string;
  title: string;
  description?: string;
  fields: Field[];
  assignedTo?: string;
  defaults?: Record<string, unknown>;
  singularLabel?: string;
  showStatus?: boolean;
  labelKey?: string;
  extraPrepare?: (values: Record<string, unknown>) => Record<string, unknown>;
}) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Record<string, unknown> | null>(null);
  const [pendingUploads, setPendingUploads] = useState(0);
  const editorRef = useRef<HTMLFormElement>(null);
  const editorOpen = editing !== null;

  const blank = useMemo(() => {
    const next: Record<string, unknown> = { ...(defaults ?? {}) };
    for (const field of fields) {
      if (next[field.name] !== undefined) continue;
      next[field.name] = field.type === "checkbox" ? false : field.type === "number" ? 0 : "";
    }
    return next;
  }, [defaults, fields]);

  const load = useCallback(async () => {
    const supabase = createClient();
    const query = supabase.from(table).select("*");
    const { data, error: loadError } = await query.order("sort_order", { ascending: true });
    if (loadError) {
      const fallback = await supabase.from(table).select("*");
      return {
        rows: (fallback.data as Record<string, unknown>[]) ?? [],
        error: fallback.error?.message ?? null,
      };
    }
    return {
      rows: (data as Record<string, unknown>[]) ?? [],
      error: null,
    };
  }, [table]);

  useEffect(() => {
    let active = true;
    void load().then(({ rows: loadedRows, error: loadError }) => {
      if (!active) return;
      setRows(loadedRows);
      setError(loadError ?? "");
    });
    return () => {
      active = false;
    };
  }, [load]);

  useEffect(() => {
    if (editorOpen) {
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [editorOpen]);

  async function getCategoryProductCount(slug: string) {
    const { count, error: countError } = await createClient()
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category", slug);
    if (countError) throw countError;
    return count ?? 0;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || saving || pendingUploads > 0) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const values = Object.fromEntries(
        fields.map((field) => [field.name, editing[field.name]])
      );
      const payload = extraPrepare ? extraPrepare(values) : values;
      for (const field of fields) {
        if (field.type === "date" && payload[field.name] === "") {
          payload[field.name] = null;
        }
      }
      if ("slug" in payload && !payload.slug && typeof payload.name === "string") {
        payload.slug = slugify(payload.name);
      }
      if ("slug" in payload && !payload.slug && typeof payload.title === "string") {
        payload.slug = slugify(payload.title);
      }

      const isEditing =
        editing.id !== undefined && editing.id !== null && editing.id !== "";
      if (table === "brands") {
        const name = String(payload.name ?? "").trim();
        if (!name) {
          setError("Enter a brand name before saving.");
          return;
        }

        const slug = slugify(String(payload.slug ?? "").trim() || name);
        if (!slug) {
          setError("Enter a URL slug containing letters or numbers.");
          return;
        }

        payload.name = name;
        payload.slug = slug;
        const identities = new Set(
          [brandIdentity(name), brandIdentity(slug)].filter(Boolean)
        );
        const duplicate = rows.find((row) => {
          if (String(row.id) === String(editing.id ?? "")) return false;
          return [row.name, row.slug].some((value) =>
            identities.has(brandIdentity(value))
          );
        });
        const existingBrand = rows.find(
          (row) => String(row.id) === String(editing.id ?? "")
        );
        const identityChanged =
          !existingBrand ||
          brandIdentity(existingBrand.name) !== brandIdentity(name) ||
          brandIdentity(existingBrand.slug) !== brandIdentity(slug);
        if (duplicate && identityChanged) {
          setError(
            `A brand already exists with the name "${String(duplicate.name ?? "this brand")}". Edit that entry instead of creating another.`
          );
          return;
        }
      }

      if (table === "categories" && isEditing) {
        const existing = rows.find((row) => String(row.id) === String(editing.id));
        const previousSlug = String(existing?.slug ?? "");
        const nextSlug = String(payload.slug ?? "");
        if (previousSlug && nextSlug !== previousSlug) {
          const productCount = await getCategoryProductCount(previousSlug);
          if (productCount > 0) {
            setError(
              `Cannot change this slug while ${productCount} products use the category. Reassign those products first.`
            );
            return;
          }
        }
      }
      const result = isEditing
        ? await supabase.from(table).update(payload).eq("id", editing.id).select("id").maybeSingle()
        : await supabase.from(table).insert(payload).select("id").single();
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (!result.data) {
        setError("No matching record was updated. Check that you still have permission to edit this item.");
        return;
      }

      setEditing(null);
      setMessage("Saved to Supabase.");
      const refreshed = await load();
      setRows(refreshed.rows);
      if (refreshed.error) setError(refreshed.error);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save this item.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      if (table === "categories") {
        const slug = String(deleteTarget.slug ?? "");
        const productCount = await getCategoryProductCount(slug);
        if (productCount > 0) {
          setError(
            `Cannot delete this category while ${productCount} products use it. Reassign those products first.`
          );
          return;
        }
      }
      const { data: deleted, error: deleteError } = await supabase
        .from(table)
        .delete()
        .eq("id", deleteTarget.id)
        .select("id")
        .maybeSingle();
      if (deleteError) {
        setError(deleteError.message);
        return;
      }
      if (!deleted) {
        setError("No matching record was deleted. Check that you still have permission to delete this item.");
        return;
      }

      const deletedId = String(deleteTarget.id);
      setRows((currentRows) =>
        currentRows.filter((row) => String(row.id) !== deletedId)
      );
      setDeleteTarget(null);
      setMessage("Deleted from Supabase.");
      const refreshed = await load();
      setRows(refreshed.rows);
      if (refreshed.error) {
        setError(`Deleted, but the list could not be refreshed: ${refreshed.error}`);
      }
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete this item."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#2b2118]">{title}</h1>
          {description ? <p className="mt-1 text-sm text-zinc-500">{description}</p> : null}
        </div>
        <Button
          type="button"
          onClick={() => {
            setError("");
            setMessage("");
            setDeleteTarget(null);
            setEditing({ ...blank });
          }}
        >
          Add
        </Button>
      </div>

      {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {message ? <p className="text-sm text-[#d0122d]">{message}</p> : null}

      {deleteTarget ? (
        <div
          role="alertdialog"
          aria-labelledby="delete-confirmation-title"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p id="delete-confirmation-title" className="text-sm text-red-900">
            Delete &quot;
            {String(
              deleteTarget[labelKey] ??
                deleteTarget.name ??
                deleteTarget.title ??
                deleteTarget.id
            )}
            &quot; permanently?
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={deleting} onClick={() => void remove()}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      ) : null}

      {editing ? (
        <form ref={editorRef} onSubmit={(event) => void save(event)} className="grid gap-4 rounded-xl border border-[#eadfce] bg-white p-5 md:grid-cols-2">
          <h2 className="md:col-span-2 font-serif text-xl text-[#2b2118]">
            {editing.id ? "Edit" : "Add"} {singularLabel ?? title.replace(/s$/, "")}
          </h2>
          {fields.map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={editing[field.name]}
              assignedTo={assignedTo}
              onChange={(value) => setEditing((current) => ({ ...current, [field.name]: value }))}
              onBusyChange={(busy) =>
                setPendingUploads((count) => Math.max(0, count + (busy ? 1 : -1)))
              }
            />
          ))}
          <div className="md:col-span-2 flex gap-2">
            <Button type="submit" disabled={saving || deleting || pendingUploads > 0}>
              {saving ? "Saving…" : pendingUploads > 0 ? "Uploading image…" : "Save"}
            </Button>
            <Button type="button" variant="outline" disabled={saving} onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#eadfce] bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[#faf6ef] text-[#9b1020]">
            <tr>
              <th className="px-4 py-3 font-medium">Item</th>
              {showStatus ? <th className="px-4 py-3 font-medium">Status</th> : null}
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const fallbackLogo =
                table === "brands" ? brandLogoFallback(row.name) : undefined;
              const imageSrc = String(
                row.image_src || row.logo_src || fallbackLogo || ""
              );
              const label = String(row[labelKey] ?? row.name ?? row.title ?? row.file_name ?? row.id);
              return (
              <tr key={String(row.id)} className="border-t border-[#eadfce]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <AdminThumb src={imageSrc || null} alt={label} />
                    <span>{label}</span>
                  </div>
                </td>
                {showStatus ? (
                  <td className="px-4 py-3 text-zinc-500">
                    {row.enabled === false || row.status === "draft" ? "Hidden" : "Published"}
                  </td>
                ) : null}
                <td className="px-4 py-3">{String(row.sort_order ?? "—")}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className="mr-3 text-[#d0122d] hover:underline disabled:opacity-50"
                    disabled={saving || deleting}
                    onClick={() => {
                      setError("");
                      setMessage("");
                      setDeleteTarget(null);
                      setEditing({ ...row });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-red-700 hover:underline disabled:opacity-50"
                    disabled={saving || deleting}
                    onClick={() => {
                      setError("");
                      setMessage("");
                      setEditing(null);
                      setDeleteTarget(row);
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
              );
            })}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={showStatus ? 4 : 3} className="px-4 py-8 text-center text-zinc-400">
                  No items yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

    </div>
  );
}

function FieldControl({
  field,
  value,
  onChange,
  assignedTo,
  onBusyChange,
}: {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  assignedTo?: string;
  onBusyChange: (busy: boolean) => void;
}) {
  if (field.type === "textarea") {
    return (
      <label className="md:col-span-2 block space-y-1.5">
        <Label>{field.label}</Label>
        <textarea
          className="min-h-28 w-full rounded-lg border border-[#eadfce] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]"
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }
  if (field.type === "checkbox") {
    return (
      <label className="flex items-center gap-2 pt-6 text-sm">
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
        {field.label}
      </label>
    );
  }
  if (field.type === "select") {
    return (
      <label className="block space-y-1.5">
        <Label>{field.label}</Label>
        <select
          className="h-9 w-full rounded-lg border border-[#eadfce] bg-white px-2 text-sm"
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
        >
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (field.type === "image" || field.type === "database-image") {
    return (
      <div className="md:col-span-2">
        <MediaPicker
          label={field.label}
          value={typeof value === "string" ? value : ""}
          assignedTo={assignedTo}
          databaseImage={field.type === "database-image"}
          bucketName={assignedTo === "homepage" ? "homepage-media" : "images"}
          onChange={onChange}
          onBusyChange={onBusyChange}
        />
      </div>
    );
  }
  return (
    <label className="block space-y-1.5">
      <Label>{field.label}</Label>
      <Input
        type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
        value={value === null || value === undefined ? "" : String(value)}
        onChange={(event) =>
          onChange(field.type === "number" ? Number(event.target.value) : event.target.value)
        }
      />
    </label>
  );
}
