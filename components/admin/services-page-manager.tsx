"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type ServiceCardPlacement = "services" | "more";
type ServiceCardIcon = "cog" | "wrench" | "sparkles" | "headset";

type ServicePageCard = {
  id: string;
  title: string;
  description: string;
  bullets: string[];
  image_src: string;
  image_alt: string;
  icon_key: ServiceCardIcon;
  href: string;
  placement: ServiceCardPlacement;
  sort_order: number;
  enabled: boolean;
};

type ServicePageCardDraft = Omit<ServicePageCard, "id">;

const blankCard = (sortOrder: number): ServicePageCardDraft => ({
  title: "",
  description: "",
  bullets: [],
  image_src: "",
  image_alt: "",
  icon_key: "wrench",
  href: "#contact",
  placement: "services",
  sort_order: sortOrder,
  enabled: true,
});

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

export function ServicesPageManager() {
  const [cards, setCards] = useState<ServicePageCard[]>([]);
  const [draft, setDraft] = useState<ServicePageCardDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCards = useCallback(async () => {
    const { data, error: loadError } = await createClient()
      .from("service_page_cards")
      .select("*")
      .order("placement", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("title", { ascending: true });

    if (loadError) throw loadError;
    return (data ?? []) as ServicePageCard[];
  }, []);

  useEffect(() => {
    let active = true;
    void loadCards()
      .then((loadedCards) => {
        if (active) setCards(loadedCards);
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError, "Unable to load Services page cards."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadCards]);

  function startCreate() {
    setDraft(blankCard(Math.max(-1, ...cards.map((card) => card.sort_order)) + 1));
    setEditingId(null);
    setError("");
    setNotice("");
  }

  function startEdit(card: ServicePageCard) {
    const { id, ...values } = card;
    setDraft({ ...values, bullets: [...values.bullets] });
    setEditingId(id);
    setError("");
    setNotice("");
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || imageBusy) return;
    if (!draft.title.trim() || !draft.description.trim()) {
      setError("Enter a card name and description before saving.");
      return;
    }
    if (draft.href.trim() && !(
      (draft.href.startsWith("/") && !draft.href.startsWith("//")) ||
      draft.href.startsWith("#") ||
      /^https?:\/\//i.test(draft.href)
    )) {
      setError("The card link must be a site path, anchor, or http(s) URL.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    const values: ServicePageCardDraft = {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      image_src: draft.image_src.trim(),
      image_alt: draft.image_alt.trim(),
      href: draft.href.trim(),
      bullets: draft.bullets.map((bullet) => bullet.trim()).filter(Boolean),
    };

    try {
      const supabase = createClient();
      const result = editingId
        ? await supabase
            .from("service_page_cards")
            .update(values)
            .eq("id", editingId)
            .select("*")
            .single()
        : await supabase
            .from("service_page_cards")
            .insert(values)
            .select("*")
            .single();

      if (result.error) throw result.error;
      if (!result.data) throw new Error("Supabase did not return the saved card.");
      const saved = result.data as ServicePageCard;
      setCards((current) =>
        [...current.filter((card) => card.id !== saved.id), saved].sort(
          (left, right) =>
            left.placement.localeCompare(right.placement) ||
            left.sort_order - right.sort_order ||
            left.title.localeCompare(right.title)
        )
      );
      setDraft(null);
      setEditingId(null);
      setNotice(`"${saved.title}" ${editingId ? "updated" : "created"}.`);
    } catch (saveError) {
      setError(errorMessage(saveError, "Unable to save this Services page card."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteCard(card: ServicePageCard) {
    if (!window.confirm(`Delete "${card.title}" from the Services page?`)) return;
    setDeletingId(card.id);
    setError("");
    setNotice("");

    try {
      const { data, error: deleteError } = await createClient()
        .from("service_page_cards")
        .delete()
        .eq("id", card.id)
        .select("id")
        .maybeSingle();
      if (deleteError) throw deleteError;
      if (!data) throw new Error("No matching card was deleted. Check your admin access.");
      setCards((current) => current.filter((item) => item.id !== card.id));
      setNotice(`"${card.title}" deleted.`);
    } catch (deleteError) {
      setError(errorMessage(deleteError, "Unable to delete this Services page card."));
    } finally {
      setDeletingId(null);
    }
  }

  const groupedCards = [
    { value: "services" as const, label: "Service cards" },
    { value: "more" as const, label: "More Services cards" },
  ];

  return (
    <main className="mx-auto max-w-[1200px] space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#35151c]">Services Page Cards</h1>
          <p className="mt-1 max-w-3xl text-sm text-[#81666b]">
            Edit every Services and More Services card, including its name, copy, bullets, image, icon, link, order, and visibility.
          </p>
        </div>
        <Button type="button" disabled={loading || Boolean(draft)} onClick={startCreate}>
          Add service card
        </Button>
      </header>

      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {notice ? <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p> : null}
      {loading ? <p role="status" className="rounded-xl border bg-white p-5 text-sm text-zinc-500">Loading Services page cards…</p> : null}

      {draft ? (
        <form onSubmit={(event) => void saveCard(event)} className="space-y-5 rounded-xl border border-[#ead4d8] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#35151c]">{editingId ? "Edit service card" : "Create service card"}</h2>
            <Button type="button" variant="outline" onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="service-card-title">Card name</Label>
              <Input id="service-card-title" required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="service-card-placement">Section</Label>
              <select id="service-card-placement" value={draft.placement} onChange={(event) => {
                if (event.target.value === "services" || event.target.value === "more") {
                  setDraft({ ...draft, placement: event.target.value });
                }
              }} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="services">Services</option>
                <option value="more">More Services</option>
              </select>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="service-card-description">Description</Label>
                <textarea id="service-card-description" required rows={4} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="service-card-bullets">Bullet points</Label>
                <textarea id="service-card-bullets" rows={5} value={draft.bullets.join("\n")} onChange={(event) => setDraft({ ...draft, bullets: event.target.value.split("\n") })} className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="One bullet per line" />
                <p className="text-xs text-zinc-500">Leave blank for the More Services card style.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="service-card-link">Learn More link</Label>
                <Input id="service-card-link" value={draft.href} onChange={(event) => setDraft({ ...draft, href: event.target.value })} placeholder="#contact or /services" />
              </div>
            </div>
            <div className="space-y-4">
              <MediaPicker
                label="Card image"
                value={draft.image_src}
                assignedTo="services-page"
                onChange={(image_src) => setDraft({ ...draft, image_src })}
                onBusyChange={setImageBusy}
              />
              <div className="space-y-2">
                <Label htmlFor="service-card-image-alt">Image description</Label>
                <Input id="service-card-image-alt" value={draft.image_alt} onChange={(event) => setDraft({ ...draft, image_alt: event.target.value })} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="service-card-icon">Card icon</Label>
                  <select id="service-card-icon" value={draft.icon_key} onChange={(event) => {
                    if (["cog", "wrench", "sparkles", "headset"].includes(event.target.value)) {
                      setDraft({ ...draft, icon_key: event.target.value as ServiceCardIcon });
                    }
                  }} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="cog">Cog</option>
                    <option value="wrench">Wrench</option>
                    <option value="sparkles">Sparkles</option>
                    <option value="headset">Headset</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="service-card-order">Display order</Label>
                  <Input id="service-card-order" type="number" value={draft.sort_order} onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value) || 0 })} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-[#593b41]">
                <input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
                Show this card on the Services page
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving || imageBusy}>{saving ? "Saving…" : editingId ? "Save changes" : "Create card"}</Button>
          </div>
        </form>
      ) : null}

      {!loading ? groupedCards.map((group) => {
        const groupRows = cards.filter((card) => card.placement === group.value);
        return (
          <section key={group.value} className="space-y-3">
            <h2 className="text-lg font-semibold text-[#35151c]">{group.label} <span className="text-sm font-normal text-zinc-500">({groupRows.length})</span></h2>
            {groupRows.length ? groupRows.map((card) => (
              <article key={card.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-[#ead4d8] bg-white p-4">
                <AdminThumb src={card.image_src} alt={card.image_alt || card.title} />
                <div className="min-w-[180px] flex-1">
                  <h3 className="font-semibold text-[#35151c]">{card.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{card.description}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Order {card.sort_order} · {card.enabled ? "Visible" : "Hidden"} · {card.bullets.length} bullet points
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={Boolean(draft) || deletingId === card.id} onClick={() => startEdit(card)}>Edit</Button>
                  <Button type="button" size="sm" variant="destructive" disabled={Boolean(draft) || deletingId === card.id} onClick={() => void deleteCard(card)}>{deletingId === card.id ? "Deleting…" : "Delete"}</Button>
                </div>
              </article>
            )) : (
              <p className="rounded-xl border border-dashed border-[#e7c6cc] bg-white px-4 py-8 text-center text-sm text-[#81666b]">
                No cards in this section yet.
              </p>
            )}
          </section>
        );
      }) : null}
    </main>
  );
}
