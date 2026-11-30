"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MarcafeHeroTemplateManager } from "@/components/admin/marcafe-hero-template-manager";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type CoffeePageSettings = {
  id: "coffee";
  shop_heading: string;
  shop_caption: string;
};

type CoffeePageCard = {
  id: string;
  slug: "beans" | "pods";
  title: string;
  caption: string;
  image_src: string;
  image_alt: string;
  overlay: "accent" | "white";
  sort_order: number;
  enabled: boolean;
};

type CoffeePageCardDraft = Omit<CoffeePageCard, "id">;

const defaultSettings: CoffeePageSettings = {
  id: "coffee",
  shop_heading: "Shop Roasted Coffee Beans",
  shop_caption: "Choose beans or pods",
};

const cardSlugs = ["beans", "pods"] as const;

function blankCard(slug: CoffeePageCard["slug"], sortOrder: number): CoffeePageCardDraft {
  return {
    slug,
    title: slug === "beans" ? "Roasted Coffee Beans" : "Pods",
    caption: "",
    image_src: "",
    image_alt: "",
    overlay: "white",
    sort_order: sortOrder,
    enabled: true,
  };
}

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

export function MarcafePagesManager() {
  const [settings, setSettings] = useState(defaultSettings);
  const [cards, setCards] = useState<CoffeePageCard[]>([]);
  const [draft, setDraft] = useState<CoffeePageCardDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadContent = useCallback(async () => {
    const supabase = createClient();
    const [settingsResult, cardsResult] = await Promise.all([
      supabase
        .from("marcafe_page_settings")
        .select("id, shop_heading, shop_caption")
        .eq("id", "coffee")
        .maybeSingle(),
      supabase
        .from("marcafe_page_cards")
        .select("id, slug, title, caption, image_src, image_alt, overlay, sort_order, enabled")
        .order("sort_order", { ascending: true })
        .order("slug", { ascending: true }),
    ]);

    if (settingsResult.error) throw settingsResult.error;
    if (cardsResult.error) throw cardsResult.error;

    return {
      settings: settingsResult.data ?? defaultSettings,
      cards: (cardsResult.data ?? []) as CoffeePageCard[],
    };
  }, []);

  useEffect(() => {
    let active = true;
    void loadContent()
      .then(({ settings: loadedSettings, cards: loadedCards }) => {
        if (!active) return;
        setSettings(loadedSettings);
        setCards(loadedCards);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(errorMessage(loadError, "Unable to load Marcafé page content."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadContent]);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingSettings(true);
    setError("");
    setNotice("");

    try {
      const { error: saveError } = await createClient()
        .from("marcafe_page_settings")
        .upsert(
          {
            ...settings,
            shop_heading: settings.shop_heading.trim(),
            shop_caption: settings.shop_caption.trim(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (saveError) throw saveError;
      setNotice("Coffee page heading and caption saved.");
    } catch (saveError) {
      setError(errorMessage(saveError, "Unable to save Coffee page settings."));
    } finally {
      setSavingSettings(false);
    }
  }

  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || imageBusy) return;
    if (!draft.title.trim() || !draft.image_src.trim()) {
      setError("Enter a card title and choose an image before saving.");
      return;
    }

    setSavingCard(true);
    setError("");
    setNotice("");

    const values: CoffeePageCardDraft = {
      ...draft,
      title: draft.title.trim(),
      caption: draft.caption.trim(),
      image_src: draft.image_src.trim(),
      image_alt: draft.image_alt.trim(),
    };

    try {
      const supabase = createClient();
      const result = editingId
        ? await supabase
            .from("marcafe_page_cards")
            .update(values)
            .eq("id", editingId)
            .select("id, slug, title, caption, image_src, image_alt, overlay, sort_order, enabled")
            .single()
        : await supabase
            .from("marcafe_page_cards")
            .insert(values)
            .select("id, slug, title, caption, image_src, image_alt, overlay, sort_order, enabled")
            .single();

      if (result.error) throw result.error;
      if (!result.data) throw new Error("Supabase did not return the saved card.");

      const saved = result.data as CoffeePageCard;
      setCards((current) =>
        [...current.filter((card) => card.id !== saved.id), saved].sort(
          (left, right) =>
            left.sort_order - right.sort_order || left.slug.localeCompare(right.slug)
        )
      );
      setDraft(null);
      setEditingId(null);
      setNotice(`${saved.title} card ${editingId ? "updated" : "created"}.`);
    } catch (saveError) {
      setError(errorMessage(saveError, "Unable to save this Coffee page card."));
    } finally {
      setSavingCard(false);
    }
  }

  async function deleteCard(card: CoffeePageCard) {
    if (!window.confirm(`Delete the ${card.title} card from the Coffee page?`)) {
      return;
    }

    setDeletingId(card.id);
    setError("");
    setNotice("");

    try {
      const { error: deleteError } = await createClient()
        .from("marcafe_page_cards")
        .delete()
        .eq("id", card.id);

      if (deleteError) throw deleteError;
      setCards((current) => current.filter((item) => item.id !== card.id));
      setNotice(`${card.title} card deleted.`);
    } catch (deleteError) {
      setError(errorMessage(deleteError, "Unable to delete this Coffee page card."));
    } finally {
      setDeletingId(null);
    }
  }

  const availableSlugs = cardSlugs.filter(
    (slug) => !cards.some((card) => card.slug === slug)
  );

  return (
    <main className="mx-auto max-w-[1200px] space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">Marcafé Pages</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Edit Coffee hero templates, page headings, category cards, images, and descriptions.
        </p>
      </header>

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
          Loading Marcafé page content…
        </p>
      ) : (
        <>
          <form
            onSubmit={(event) => void saveSettings(event)}
            className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5"
          >
            <h2 className="text-lg font-semibold text-[#2b2118]">Coffee section heading</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="marcafe-shop-heading">Heading</Label>
                <Input
                  id="marcafe-shop-heading"
                  required
                  value={settings.shop_heading}
                  onChange={(event) =>
                    setSettings({ ...settings, shop_heading: event.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="marcafe-shop-caption">Description</Label>
                <Input
                  id="marcafe-shop-caption"
                  value={settings.shop_caption}
                  onChange={(event) =>
                    setSettings({ ...settings, shop_caption: event.target.value })
                  }
                />
              </div>
            </div>
            <Button type="submit" disabled={savingSettings}>
              {savingSettings ? "Saving…" : "Save heading"}
            </Button>
          </form>

          <MarcafeHeroTemplateManager />

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#2b2118]">Coffee category cards</h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Manage the beans and pods cards shown on the Coffee page.
                </p>
              </div>
              <Button
                type="button"
                disabled={Boolean(draft) || availableSlugs.length === 0 || savingCard}
                onClick={() => {
                  const slug = availableSlugs[0];
                  if (!slug) return;
                  setDraft(
                    blankCard(
                      slug,
                      Math.max(-1, ...cards.map((card) => card.sort_order)) + 1
                    )
                  );
                  setEditingId(null);
                  setError("");
                  setNotice("");
                }}
              >
                Add card
              </Button>
            </div>

            {draft ? (
              <form
                onSubmit={(event) => void saveCard(event)}
                className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold text-[#2b2118]">
                    {editingId ? "Edit card" : `Create ${draft.slug} card`}
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDraft(null);
                      setEditingId(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="coffee-card-title">Title</Label>
                      <Input
                        id="coffee-card-title"
                        required
                        value={draft.title}
                        onChange={(event) =>
                          setDraft({ ...draft, title: event.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="coffee-card-caption">Description</Label>
                      <textarea
                        id="coffee-card-caption"
                        rows={3}
                        value={draft.caption}
                        onChange={(event) =>
                          setDraft({ ...draft, caption: event.target.value })
                        }
                        className="min-h-24 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm outline-none focus:border-[#d0122d]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="coffee-card-alt">Image description</Label>
                      <Input
                        id="coffee-card-alt"
                        value={draft.image_alt}
                        onChange={(event) =>
                          setDraft({ ...draft, image_alt: event.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <MediaPicker
                      label="Card image"
                      value={draft.image_src}
                      assignedTo={`marcafe-page:${draft.slug}`}
                      onBusyChange={setImageBusy}
                      onChange={(image_src) => setDraft({ ...draft, image_src })}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="coffee-card-order">Display order</Label>
                        <Input
                          id="coffee-card-order"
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
                      <div className="space-y-2">
                        <Label htmlFor="coffee-card-overlay">Text color</Label>
                        <select
                          id="coffee-card-overlay"
                          value={draft.overlay}
                          onChange={(event) => {
                            if (event.target.value === "accent" || event.target.value === "white") {
                              setDraft({ ...draft, overlay: event.target.value });
                            }
                          }}
                          className="h-9 w-full rounded-md border border-[#eadfce] bg-white px-3 text-sm"
                        >
                          <option value="accent">Red</option>
                          <option value="white">White</option>
                        </select>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-[#2b2118]">
                      <input
                        type="checkbox"
                        checked={draft.enabled}
                        onChange={(event) =>
                          setDraft({ ...draft, enabled: event.target.checked })
                        }
                      />
                      Show card on Coffee page
                    </label>
                  </div>
                </div>
                <Button type="submit" disabled={savingCard || imageBusy}>
                  {savingCard ? "Saving…" : editingId ? "Save changes" : "Create card"}
                </Button>
              </form>
            ) : null}

            {cards.length ? (
              <div className="space-y-3">
                {cards.map((card) => (
                  <article
                    key={card.id}
                    className="flex flex-wrap items-center gap-4 rounded-xl border border-[#eadfce] bg-white p-4"
                  >
                    <AdminThumb src={card.image_src} alt={card.image_alt || card.title} />
                    <div className="min-w-[180px] flex-1">
                      <h3 className="font-semibold text-[#2b2118]">{card.title}</h3>
                      <p className="mt-1 text-sm text-zinc-500">{card.caption}</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        {card.slug} · Order {card.sort_order} ·{" "}
                        {card.enabled ? "Visible" : "Hidden"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={Boolean(draft) || savingCard || deletingId === card.id}
                        onClick={() => {
                          const { id, ...values } = card;
                          setDraft(values);
                          setEditingId(id);
                          setError("");
                          setNotice("");
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={Boolean(draft) || savingCard || deletingId === card.id}
                        onClick={() => void deleteCard(card)}
                      >
                        {deletingId === card.id ? "Deleting…" : "Delete"}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[#e7c6cc] bg-white px-4 py-8 text-center text-sm text-[#81666b]">
                No Coffee page cards yet. Add a beans or pods card to show it on the website.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
