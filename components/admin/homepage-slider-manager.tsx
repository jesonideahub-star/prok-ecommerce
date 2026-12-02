"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import Image from "@/components/media-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  parseSliderCanvasElements,
  type SliderCanvasElement,
} from "@/lib/cms/homepage-slider";
import { createClient } from "@/lib/supabase/client";

type Slider = {
  id?: number;
  number: number;
  link: string;
  text: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image_src: string;
  alt: string;
  fit: "cover" | "contain";
  button_label: string;
  button_href: string;
  enabled: boolean;
  sort_order: number;
  background_color: string;
  text_color: string;
  overlay_color: string;
  overlay_opacity: number;
  button_color: string;
  canvas_elements: SliderCanvasElement[];
};

type SliderRow = Omit<Slider, "id" | "canvas_elements"> & {
  id: number;
  canvas_elements?: unknown;
};
type ProductImage = {
  id: string;
  name: string;
  category: string;
  image_src: string;
};

const defaultSlider: Slider = {
  number: 1,
  link: "",
  text: "",
  eyebrow: "",
  title: "New homepage banner",
  subtitle: "",
  image_src: "",
  alt: "",
  fit: "cover",
  button_label: "Shop Now",
  button_href: "/espresso-machines",
  enabled: true,
  sort_order: 1,
  background_color: "#FCEAEC",
  text_color: "#FFFFFF",
  overlay_color: "#000000",
  overlay_opacity: 30,
  button_color: "#A20D21",
  canvas_elements: [],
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

function colorOrFallback(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value)
    ? value
    : fallback;
}

function numberOrFallback(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function stringOrFallback(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function mapSliderRow(row: SliderRow): Slider {
  return {
    ...defaultSlider,
    ...row,
    id: row.id,
    link: stringOrFallback(row.link, ""),
    text: stringOrFallback(row.text, ""),
    eyebrow: stringOrFallback(row.eyebrow, ""),
    title: stringOrFallback(row.title, ""),
    subtitle: stringOrFallback(row.subtitle, ""),
    image_src: stringOrFallback(row.image_src, ""),
    alt: stringOrFallback(row.alt, ""),
    fit: row.fit === "contain" ? "contain" : "cover",
    button_label: stringOrFallback(row.button_label, ""),
    button_href: stringOrFallback(row.button_href, ""),
    number: numberOrFallback(row.number, 0),
    sort_order: numberOrFallback(row.sort_order, 0),
    overlay_opacity: Math.min(100, Math.max(0, numberOrFallback(row.overlay_opacity, 30))),
    background_color: colorOrFallback(row.background_color, defaultSlider.background_color),
    text_color: colorOrFallback(row.text_color, defaultSlider.text_color),
    overlay_color: colorOrFallback(row.overlay_color, defaultSlider.overlay_color),
    button_color: colorOrFallback(row.button_color, defaultSlider.button_color),
    canvas_elements: parseSliderCanvasElements(row.canvas_elements),
  };
}

function formatCategory(category: string) {
  return category
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function validDestination(value: string) {
  return (
    !value ||
    (value.startsWith("/") && !value.startsWith("//")) ||
    /^https?:\/\//i.test(value)
  );
}

function createLayerId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function sliderLayerLabel(element: SliderCanvasElement) {
  if (element.type === "image") return element.alt || "Image";
  if (element.type === "button") return `Button: ${element.content || "Button"}`;
  return element.content || "Text";
}

export function HomepageSliderManager() {
  const [slides, setSlides] = useState<Slider[]>([]);
  const [products, setProducts] = useState<ProductImage[]>([]);
  const [draft, setDraft] = useState<Slider | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Slider | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [productLoadError, setProductLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const editorRef = useRef<HTMLFormElement>(null);
  const hasDraft = draft !== null;
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!hasDraft) return;
    const frame = window.requestAnimationFrame(() =>
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
    return () => window.cancelAnimationFrame(frame);
  }, [hasDraft]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const supabase = createClient();
        const [slidesResult, productsResult] = await Promise.all([
          supabase.from("home_screens").select("*").order("sort_order"),
          supabase
            .from("products")
            .select("id, name, category, image_src")
            .eq("status", "published")
            .not("image_src", "is", null)
            .order("category")
            .order("name"),
        ]);

        if (slidesResult.error) throw slidesResult.error;
        if (!active) return;

        setSlides(
          ((slidesResult.data ?? []) as SliderRow[]).map(mapSliderRow)
        );
        if (productsResult.error) {
          setProductLoadError(
            getErrorMessage(productsResult.error, "Unable to load product images.")
          );
        } else {
          setProducts(
            ((productsResult.data ?? []) as ProductImage[]).filter((product) =>
              product.image_src?.trim()
            )
          );
        }
      } catch (loadError) {
        if (active) {
          setLoadError(
            getErrorMessage(loadError, "Unable to load homepage sliders.")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products]
  );
  const categoryProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          categoryFilter === "all" || product.category === categoryFilter
      ),
    [categoryFilter, products]
  );

  function startAdding() {
    const nextOrder =
      Math.max(0, ...slides.map((slide) => Number(slide.sort_order) || 0)) + 1;
    setError("");
    setNotice("");
    setDeleteTarget(null);
    setCategoryFilter("all");
    const newDraft: Slider = {
      ...defaultSlider,
      number: nextOrder,
      sort_order: nextOrder,
      canvas_elements: [],
    };
    setDraft(newDraft);
    setSelectedLayerId(null);
  }

  function startEditing(slide: Slider) {
    setError("");
    setNotice("");
    setDeleteTarget(null);
    setCategoryFilter("all");
    const layers = parseSliderCanvasElements(slide.canvas_elements);
    setDraft({ ...slide, canvas_elements: layers });
    setSelectedLayerId(layers[0]?.id ?? null);
  }

  async function saveSlide(publishImmediately: boolean) {
    if (!draft || saving || pendingUploads > 0) return;
    const title = stringOrFallback(draft.title, "").trim();
    const link = stringOrFallback(draft.link, "").trim();
    const buttonHref = stringOrFallback(draft.button_href, "").trim();
    const imageSrc = stringOrFallback(draft.image_src, "").trim();
    if (!title) {
      setError("Enter a title for this slider.");
      return;
    }
    if (!validDestination(link) || !validDestination(buttonHref)) {
      setError("Links must be an internal path or an http(s) URL.");
      return;
    }
    if (
      draft.canvas_elements.some(
        (element) => element.type === "button" && !validDestination(element.href)
      )
    ) {
      setError("Button links must be an internal path or an http(s) URL.");
      return;
    }
    if (
      draft.canvas_elements.some(
        (element) =>
          element.type === "image" && element.visible && !element.src.trim()
      )
    ) {
      setError("Choose an image for each visible image layer or hide/delete that layer.");
      return;
    }
    if (!imageSrc && !draft.canvas_elements.some((element) => element.visible)) {
      setError("Add at least one image, text layer, or button to this banner.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const publishOrder = Math.min(
      0,
      ...slides
        .filter((slide) => slide.id !== draft.id)
        .map((slide) => slide.sort_order - 1)
    );
    const payload = {
      number: draft.number,
      link: link || null,
      text: stringOrFallback(draft.text, "").trim() || null,
      eyebrow: stringOrFallback(draft.eyebrow, "").trim() || null,
      title,
      subtitle: stringOrFallback(draft.subtitle, "").trim() || null,
      image_src: imageSrc,
      alt: stringOrFallback(draft.alt, "").trim() || title,
      fit: draft.fit,
      button_label: stringOrFallback(draft.button_label, "").trim() || null,
      button_href: buttonHref || null,
      enabled: publishImmediately || draft.enabled,
      sort_order: publishImmediately ? publishOrder : draft.sort_order,
      background_color: draft.background_color,
      text_color: draft.text_color,
      overlay_color: draft.overlay_color,
      overlay_opacity: draft.overlay_opacity,
      button_color: draft.button_color,
      canvas_elements: draft.canvas_elements,
    };

    try {
      const supabase = createClient();
      const result = draft.id
        ? await supabase
            .from("home_screens")
            .update(payload)
            .eq("id", draft.id)
            .select("*")
            .maybeSingle()
        : await supabase.from("home_screens").insert(payload).select("*").single();

      if (result.error) throw result.error;
      if (!result.data) {
        throw new Error("No matching slider was saved. Check your admin access.");
      }

      const saved = mapSliderRow(result.data as SliderRow);
      setSlides((current) =>
        [...current.filter((slide) => slide.id !== saved.id), saved].sort(
          (a, b) => a.sort_order - b.sort_order
        )
      );
      setDraft(null);
      setNotice(
        publishImmediately
          ? "Slider is now live on the homepage."
          : "Homepage slider saved."
      );
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save this homepage slider."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteSlide() {
    if (!deleteTarget?.id || deleting) return;
    setDeleting(true);
    setError("");
    setNotice("");

    try {
      const { data, error: deleteError } = await createClient()
        .from("home_screens")
        .delete()
        .eq("id", deleteTarget.id)
        .select("id")
        .maybeSingle();

      if (deleteError) throw deleteError;
      if (!data) throw new Error("The slider was not found to delete.");

      setSlides((current) => current.filter((slide) => slide.id !== deleteTarget.id));
      setDeleteTarget(null);
      setNotice("Homepage slider deleted.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete this slider."));
    } finally {
      setDeleting(false);
    }
  }

  function selectProductImage(product: ProductImage) {
    if (!draft) return;

    const selectedLayer = draft.canvas_elements.find(
      (element) => element.id === selectedLayerId
    );
    if (selectedLayer?.type === "image" && !selectedLayer.src.trim()) {
      updateCanvasLayer(selectedLayer.id, (element) =>
        element.type === "image"
          ? { ...element, src: product.image_src, alt: product.name }
          : element
      );
      return;
    }

    const imageCount = draft.canvas_elements.filter(
      (element) => element.type === "image"
    ).length;
    const newLayer: SliderCanvasElement = {
      id: createLayerId(),
      type: "image",
      src: product.image_src,
      alt: product.name,
      x: Math.min(86, 50 + imageCount * 7),
      y: 12,
      width: 14,
      height: 76,
      fit: "contain",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    setDraft((current) =>
      current
        ? { ...current, canvas_elements: [...current.canvas_elements, newLayer] }
        : current
    );
    setSelectedLayerId(newLayer.id);
  }

  function updateDraft<K extends keyof Slider>(key: K, value: Slider[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateCanvasLayer(
    id: string,
    update: (element: SliderCanvasElement) => SliderCanvasElement
  ) {
    setDraft((current) =>
      current
        ? {
            ...current,
            canvas_elements: current.canvas_elements.map((element) =>
              element.id === id ? update(element) : element
            ),
          }
        : current
    );
  }

  function addTextLayer() {
    const layer: SliderCanvasElement = {
      id: createLayerId(),
      type: "text",
      content: "New text",
      x: 35,
      y: 40,
      width: 30,
      fontSize: 30,
      color: "#2B2118",
      fontFamily: "sans",
      fontWeight: "normal",
      align: "left",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    setDraft((current) =>
      current
        ? { ...current, canvas_elements: [...current.canvas_elements, layer] }
        : current
    );
    setSelectedLayerId(layer.id);
  }

  function addImageLayer() {
    if (!draft) return;
    const imageCount = draft.canvas_elements.filter(
      (element) => element.type === "image"
    ).length;
    const layer: SliderCanvasElement = {
      id: createLayerId(),
      type: "image",
      src: "",
      alt: "Banner image",
      x: Math.min(86, 50 + imageCount * 7),
      y: 12,
      width: 14,
      height: 76,
      fit: "contain",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    setDraft((current) =>
      current
        ? { ...current, canvas_elements: [...current.canvas_elements, layer] }
        : current
    );
    setSelectedLayerId(layer.id);
  }

  function addButtonLayer() {
    const layer: SliderCanvasElement = {
      id: createLayerId(),
      type: "button",
      content: "Shop now",
      href: "/",
      x: 6,
      y: 77,
      width: 21,
      height: 15,
      fontSize: 17,
      textColor: "#FFFFFF",
      backgroundColor: "#D7192D",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    setDraft((current) =>
      current
        ? { ...current, canvas_elements: [...current.canvas_elements, layer] }
        : current
    );
    setSelectedLayerId(layer.id);
  }

  function deleteCanvasLayer(id: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            canvas_elements: current.canvas_elements.filter(
              (element) => element.id !== id
            ),
          }
        : current
    );
    setSelectedLayerId((current) => (current === id ? null : current));
  }

  function duplicateCanvasLayer(id: string) {
    const element = draft?.canvas_elements.find((layer) => layer.id === id);
    if (!element) return;
    const copy: SliderCanvasElement = {
      ...element,
      id: createLayerId(),
      x: Math.min(100 - element.width, element.x + 3),
      y:
        element.type === "text"
          ? Math.min(100, element.y + 3)
          : Math.min(100 - element.height, element.y + 3),
    };
    setDraft((current) =>
      current
        ? { ...current, canvas_elements: [...current.canvas_elements, copy] }
        : current
    );
    setSelectedLayerId(copy.id);
  }

  function moveCanvasLayerOrder(id: string, direction: -1 | 1) {
    setDraft((current) => {
      if (!current) return current;
      const index = current.canvas_elements.findIndex((layer) => layer.id === id);
      const nextIndex = index + direction;
      if (
        index < 0 ||
        nextIndex < 0 ||
        nextIndex >= current.canvas_elements.length
      ) {
        return current;
      }
      const canvasElements = [...current.canvas_elements];
      [canvasElements[index], canvasElements[nextIndex]] = [
        canvasElements[nextIndex],
        canvasElements[index],
      ];
      return { ...current, canvas_elements: canvasElements };
    });
  }

  function toggleCanvasLayerVisibility(id: string) {
    updateCanvasLayer(id, (element) => ({
      ...element,
      visible: !element.visible,
    }));
  }

  function startDragging(
    event: ReactPointerEvent<HTMLElement>,
    element: SliderCanvasElement,
    mode: "move" | "resize"
  ) {
    const stage = event.currentTarget.closest<HTMLElement>("[data-slider-canvas]");
    if (!stage) return;

    dragRef.current = {
      id: element.id,
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      x: element.x,
      y: element.y,
      width: element.width,
      height: element.type === "text" ? 0 : element.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedLayerId(element.id);
    event.preventDefault();
    event.stopPropagation();
  }

  function moveCanvasLayer(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    const stage = event.currentTarget.closest<HTMLElement>("[data-slider-canvas]");
    if (!drag || drag.pointerId !== event.pointerId || !stage) return;

    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const deltaX = ((event.clientX - drag.startX) / bounds.width) * 100;
    const deltaY = ((event.clientY - drag.startY) / bounds.height) * 100;
    updateCanvasLayer(drag.id, (element) => {
      if (drag.mode === "resize" && element.type !== "text") {
        return {
          ...element,
          width: Math.max(1, Math.min(100 - element.x, drag.width + deltaX)),
          height: Math.max(1, Math.min(100 - element.y, drag.height + deltaY)),
        };
      }
      return {
        ...element,
        x: Math.max(0, Math.min(100 - element.width, drag.x + deltaX)),
        y:
          element.type === "text"
            ? Math.max(0, Math.min(100, drag.y + deltaY))
            : Math.max(0, Math.min(100 - element.height, drag.y + deltaY)),
      };
    });
  }

  function stopDragging() {
    dragRef.current = null;
  }

  function updateLayerNumber(
    id: string,
    key: "x" | "y" | "width" | "height" | "fontSize",
    value: number
  ) {
    updateCanvasLayer(id, (element) => {
      const safeValue = Number.isFinite(value) ? value : 0;
      if (key === "x") {
        return { ...element, x: Math.max(0, Math.min(100 - element.width, safeValue)) };
      }
      if (key === "y") {
        const maxY = element.type === "text" ? 100 : 100 - element.height;
        return { ...element, y: Math.max(0, Math.min(maxY, safeValue)) };
      }
      if (key === "width") {
        return { ...element, width: Math.max(1, Math.min(100 - element.x, safeValue)) };
      }
      if (key === "height" && element.type !== "text") {
        return { ...element, height: Math.max(1, Math.min(100 - element.y, safeValue)) };
      }
      if (key === "fontSize" && element.type !== "image") {
        const maxFontSize = element.type === "button" ? 60 : 160;
        return {
          ...element,
          fontSize: Math.max(8, Math.min(maxFontSize, safeValue)),
        };
      }
      return element;
    });
  }

  function updateLayerTransform(
    id: string,
    key: "rotation" | "opacity",
    value: number
  ) {
    const safeValue = Number.isFinite(value) ? value : 0;
    updateCanvasLayer(id, (element) =>
      key === "rotation"
        ? { ...element, rotation: Math.max(-180, Math.min(180, safeValue)) }
        : { ...element, opacity: Math.max(0, Math.min(100, safeValue)) }
    );
  }

  const activeLayer = draft?.canvas_elements.find(
    (element) => element.id === selectedLayerId
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#2b2118]">Homepage Sliders</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Create and style multiple hero slides, or choose an image from the product catalog.
          </p>
        </div>
        <Button type="button" disabled={loading || Boolean(loadError) || Boolean(draft)} onClick={startAdding}>
          Add slider
        </Button>
      </header>

      {loadError || (error && !draft && !deleteTarget) ? (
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
          Loading homepage sliders…
        </p>
      ) : loadError ? null : (
        <>
          {draft ? (
            <form
              ref={editorRef}
              onSubmit={(event) => {
                event.preventDefault();
                void saveSlide(false);
              }}
              className="scroll-mt-6 space-y-5 rounded-xl border border-[#eadfce] bg-white p-5"
            >
              <div>
                <h2 className="font-serif text-xl text-[#2b2118]">
                  {draft.id ? "Edit slider template" : "Create slider template"}
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Add layers, drag them into place, and build a complete banner composition.
                </p>
              </div>
              {error ? (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="slider-title">Template name</Label>
                    <Input
                      id="slider-title"
                      required
                      value={draft.title}
                      onChange={(event) => updateDraft("title", event.target.value)}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={addTextLayer}>
                      Add text
                    </Button>
                    <Button type="button" variant="outline" onClick={addImageLayer}>
                      Add image
                    </Button>
                    <Button type="button" variant="outline" onClick={addButtonLayer}>
                      Add button
                    </Button>
                  </div>

                  <div
                    data-slider-canvas
                    className="relative min-h-[180px] w-full overflow-hidden rounded-lg border border-[#eadfce] shadow-inner"
                    style={{
                      aspectRatio: "3 / 1",
                      containerType: "inline-size",
                      backgroundColor: draft.background_color,
                    }}
                  >
                    {draft.image_src ? (
                      <Image
                        src={draft.image_src}
                        alt=""
                        fill
                        className={draft.fit === "contain" ? "object-contain" : "object-cover"}
                        sizes="(min-width: 1280px) 65vw, 100vw"
                      />
                    ) : null}
                    {draft.image_src && draft.overlay_opacity > 0 ? (
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundColor: draft.overlay_color,
                          opacity: draft.overlay_opacity / 100,
                        }}
                      />
                    ) : null}
                    {draft.canvas_elements.map((element, index) => {
                      if (!element.visible) return null;
                      const selected = element.id === selectedLayerId;
                      const layerStyle = {
                        left: `${element.x}%`,
                        top: `${element.y}%`,
                        width: `${element.width}%`,
                        opacity: element.opacity / 100,
                        transform: `rotate(${element.rotation}deg)`,
                        transformOrigin: "center",
                        zIndex: index + 10,
                        ...(element.type === "text"
                          ? { fontSize: `${(element.fontSize / 1024) * 100}cqw` }
                          : { height: `${element.height}%` }),
                      };

                      return (
                        <div
                          key={element.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`Select ${sliderLayerLabel(element)}`}
                          onPointerDown={(event) => startDragging(event, element, "move")}
                          onPointerMove={moveCanvasLayer}
                          onPointerUp={stopDragging}
                          onPointerCancel={stopDragging}
                          className={`absolute ${
                            selected
                              ? "outline-2 outline-offset-2 outline-blue-500"
                              : "outline-1 outline-transparent hover:outline-blue-300"
                          }`}
                          style={{
                            ...layerStyle,
                            cursor: "move",
                            touchAction: "none",
                            userSelect: "none",
                            fontSize:
                              element.type !== "image"
                                ? `${(element.fontSize / 1024) * 100}cqw`
                                : undefined,
                            color:
                              element.type === "text"
                                ? element.color
                                : element.type === "button"
                                  ? element.textColor
                                  : undefined,
                            fontFamily:
                              element.type === "text" && element.fontFamily === "serif"
                                ? "Georgia, serif"
                                : undefined,
                            fontWeight:
                              element.type === "text" ? element.fontWeight : undefined,
                            textAlign:
                              element.type === "text" ? element.align : undefined,
                          }}
                        >
                          {element.type === "image" ? (
                            element.src ? (
                              <Image
                                src={element.src}
                                alt={element.alt}
                                fill
                                className={
                                  element.fit === "contain"
                                    ? "object-contain"
                                    : "object-cover"
                                }
                                sizes="(min-width: 1280px) 15vw, 25vw"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center border border-dashed border-blue-400 bg-white/70 text-[10px] text-zinc-600">
                                Choose image
                              </div>
                            )
                          ) : element.type === "button" ? (
                            <div
                              className="flex h-full w-full items-center justify-center overflow-hidden rounded-full px-2 text-center font-semibold"
                              style={{
                                color: element.textColor,
                                backgroundColor: element.backgroundColor,
                                fontSize: `${(element.fontSize / 1024) * 100}cqw`,
                              }}
                            >
                              {element.content}
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap break-words leading-tight">
                              {element.content}
                            </div>
                          )}
                          {element.type !== "text" ? (
                            <button
                              type="button"
                              aria-label={`Resize ${sliderLayerLabel(element)}`}
                              onPointerDown={(event) =>
                                startDragging(event, element, "resize")
                              }
                              onPointerMove={moveCanvasLayer}
                              onPointerUp={stopDragging}
                              onPointerCancel={stopDragging}
                              className="absolute -bottom-2 -right-2 size-3.5 touch-none rounded-sm border-2 border-white bg-blue-500 shadow"
                              style={{ cursor: "nwse-resize" }}
                            />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                  <div className="space-y-2 rounded-lg border border-[#eadfce] bg-[#faf6ef] p-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#2b2118]">Layers</h3>
                      <span className="text-xs text-zinc-500">
                        {draft.canvas_elements.length}
                      </span>
                    </div>
                    <div className="max-h-64 space-y-1 overflow-y-auto">
                      {[...draft.canvas_elements].reverse().map((element) => (
                        <div
                          key={element.id}
                          className={`flex items-center gap-1 rounded-md border p-1 ${
                            selectedLayerId === element.id
                              ? "border-blue-500 bg-white"
                              : "border-transparent hover:bg-white"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedLayerId(element.id)}
                            className="min-w-0 flex-1 truncate px-1 text-left text-xs text-zinc-700"
                          >
                            {element.type} · {sliderLayerLabel(element)}
                          </button>
                          <button
                            type="button"
                            aria-label={`${element.visible ? "Hide" : "Show"} ${sliderLayerLabel(element)}`}
                            onClick={() => toggleCanvasLayerVisibility(element.id)}
                            className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                          >
                            {element.visible ? "Hide" : "Show"}
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${sliderLayerLabel(element)} forward`}
                            onClick={() => moveCanvasLayerOrder(element.id, 1)}
                            className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${sliderLayerLabel(element)} backward`}
                            onClick={() => moveCanvasLayerOrder(element.id, -1)}
                            className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            aria-label={`Duplicate ${sliderLayerLabel(element)}`}
                            onClick={() => duplicateCanvasLayer(element.id)}
                            className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${sliderLayerLabel(element)}`}
                            onClick={() => deleteCanvasLayer(element.id)}
                            className="rounded px-1.5 py-1 text-[10px] text-red-700 hover:bg-red-50"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    {draft.canvas_elements.length === 0 ? (
                      <p className="text-sm text-zinc-500">No layers added yet.</p>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ColorControl
                      id="slider-background-color"
                      label="Background color"
                      value={draft.background_color}
                      onChange={(value) => updateDraft("background_color", value)}
                    />
                    <ColorControl
                      id="slider-overlay-color"
                      label="Background image overlay"
                      value={draft.overlay_color}
                      onChange={(value) => updateDraft("overlay_color", value)}
                    />
                  </div>
                  <label className="block space-y-1.5">
                    <Label htmlFor="slider-overlay-opacity">
                      Overlay opacity ({draft.overlay_opacity}%)
                    </Label>
                    <input
                      id="slider-overlay-opacity"
                      type="range"
                      min="0"
                      max="80"
                      value={draft.overlay_opacity}
                      onChange={(event) =>
                        updateDraft("overlay_opacity", Number(event.target.value))
                      }
                      className="w-full accent-[#d0122d]"
                    />
                  </label>

                  {activeLayer ? (
                    <section className="space-y-3 rounded-lg border border-[#eadfce] bg-[#faf6ef] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#2b2118]">
                          Edit selected layer
                        </h3>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => duplicateCanvasLayer(activeLayer.id)}
                        >
                          Duplicate
                        </Button>
                      </div>
                      {activeLayer.type === "text" ? (
                        <>
                          <label className="block space-y-1.5">
                            <Label htmlFor="layer-content">Text</Label>
                            <textarea
                              id="layer-content"
                              className="min-h-20 w-full rounded-md border border-[#eadfce] bg-white px-3 py-2 text-sm"
                              value={activeLayer.content}
                              onChange={(event) =>
                                updateCanvasLayer(activeLayer.id, (element) =>
                                  element.type === "text"
                                    ? { ...element, content: event.target.value }
                                    : element
                                )
                              }
                            />
                          </label>
                          <ColorControl
                            id="layer-text-color"
                            label="Text color"
                            value={activeLayer.color}
                            onChange={(color) =>
                              updateCanvasLayer(activeLayer.id, (element) =>
                                element.type === "text"
                                  ? { ...element, color }
                                  : element
                              )
                            }
                          />
                          <label className="flex items-center gap-2 text-sm text-[#2b2118]">
                            <input
                              type="checkbox"
                              checked={activeLayer.fontWeight === "bold"}
                              onChange={(event) =>
                                updateCanvasLayer(activeLayer.id, (element) =>
                                  element.type === "text"
                                    ? {
                                        ...element,
                                        fontWeight: event.target.checked
                                          ? "bold"
                                          : "normal",
                                      }
                                    : element
                                )
                              }
                            />
                            Bold text
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block space-y-1.5">
                              <Label htmlFor="layer-font-family">Font</Label>
                              <select
                                id="layer-font-family"
                                value={activeLayer.fontFamily}
                                onChange={(event) =>
                                  updateCanvasLayer(activeLayer.id, (element) =>
                                    element.type === "text"
                                      ? {
                                          ...element,
                                          fontFamily:
                                            event.target.value === "serif"
                                              ? "serif"
                                              : "sans",
                                        }
                                      : element
                                  )
                                }
                                className="h-10 w-full rounded-md border border-[#eadfce] bg-white px-3 text-sm"
                              >
                                <option value="serif">Serif</option>
                                <option value="sans">Sans serif</option>
                              </select>
                            </label>
                            <label className="block space-y-1.5">
                              <Label htmlFor="layer-text-align">Align</Label>
                              <select
                                id="layer-text-align"
                                value={activeLayer.align}
                                onChange={(event) =>
                                  updateCanvasLayer(activeLayer.id, (element) =>
                                    element.type === "text"
                                      ? {
                                          ...element,
                                          align:
                                            event.target.value === "center" ||
                                            event.target.value === "right"
                                              ? event.target.value
                                              : "left",
                                        }
                                      : element
                                  )
                                }
                                className="h-10 w-full rounded-md border border-[#eadfce] bg-white px-3 text-sm"
                              >
                                <option value="left">Left</option>
                                <option value="center">Center</option>
                                <option value="right">Right</option>
                              </select>
                            </label>
                          </div>
                        </>
                      ) : activeLayer.type === "image" ? (
                        <>
                          <MediaPicker
                            label="Selected image"
                            value={activeLayer.src}
                            assignedTo="homepage-slider-layer"
                            bucketName="homepage-media"
                            onBusyChange={(busy) =>
                              setPendingUploads((current) =>
                                Math.max(0, current + (busy ? 1 : -1))
                              )
                            }
                            onChange={(src) =>
                              updateCanvasLayer(activeLayer.id, (element) =>
                                element.type === "image"
                                  ? { ...element, src }
                                  : element
                              )
                            }
                          />
                          <label className="block space-y-1.5">
                            <Label htmlFor="layer-alt">Image description</Label>
                            <Input
                              id="layer-alt"
                              value={activeLayer.alt}
                              onChange={(event) =>
                                updateCanvasLayer(activeLayer.id, (element) =>
                                  element.type === "image"
                                    ? { ...element, alt: event.target.value }
                                    : element
                                )
                              }
                            />
                          </label>
                          <label className="block space-y-1.5">
                            <Label htmlFor="layer-image-fit">Image fit</Label>
                            <select
                              id="layer-image-fit"
                              value={activeLayer.fit}
                              onChange={(event) =>
                                updateCanvasLayer(activeLayer.id, (element) =>
                                  element.type === "image"
                                    ? {
                                        ...element,
                                        fit:
                                          event.target.value === "cover"
                                            ? "cover"
                                            : "contain",
                                      }
                                    : element
                                )
                              }
                              className="h-10 w-full rounded-md border border-[#eadfce] bg-white px-3 text-sm"
                            >
                              <option value="contain">Contain</option>
                              <option value="cover">Cover</option>
                            </select>
                          </label>
                        </>
                      ) : (
                        <>
                          <label className="block space-y-1.5">
                            <Label htmlFor="layer-button-text">Button text</Label>
                            <Input
                              id="layer-button-text"
                              value={activeLayer.content}
                              onChange={(event) =>
                                updateCanvasLayer(activeLayer.id, (element) =>
                                  element.type === "button"
                                    ? { ...element, content: event.target.value }
                                    : element
                                )
                              }
                            />
                          </label>
                          <label className="block space-y-1.5">
                            <Label htmlFor="layer-button-href">Button link</Label>
                            <Input
                              id="layer-button-href"
                              value={activeLayer.href}
                              onChange={(event) =>
                                updateCanvasLayer(activeLayer.id, (element) =>
                                  element.type === "button"
                                    ? { ...element, href: event.target.value }
                                    : element
                                )
                              }
                              placeholder="/flavours"
                            />
                          </label>
                          <ColorControl
                            id="layer-button-color"
                            label="Button color"
                            value={activeLayer.backgroundColor}
                            onChange={(backgroundColor) =>
                              updateCanvasLayer(activeLayer.id, (element) =>
                                element.type === "button"
                                  ? { ...element, backgroundColor }
                                  : element
                              )
                            }
                          />
                          <ColorControl
                            id="layer-button-text-color"
                            label="Button text color"
                            value={activeLayer.textColor}
                            onChange={(textColor) =>
                              updateCanvasLayer(activeLayer.id, (element) =>
                                element.type === "button"
                                  ? { ...element, textColor }
                                  : element
                              )
                            }
                          />
                        </>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <NumberControl
                          id="layer-x"
                          label="X position (%)"
                          min={0}
                          max={100 - activeLayer.width}
                          value={activeLayer.x}
                          onChange={(value) =>
                            updateLayerNumber(activeLayer.id, "x", value)
                          }
                        />
                        <NumberControl
                          id="layer-y"
                          label="Y position (%)"
                          min={0}
                          max={
                            activeLayer.type === "text"
                              ? 100
                              : 100 - activeLayer.height
                          }
                          value={activeLayer.y}
                          onChange={(value) =>
                            updateLayerNumber(activeLayer.id, "y", value)
                          }
                        />
                        <NumberControl
                          id="layer-width"
                          label="Width (%)"
                          min={1}
                          max={100 - activeLayer.x}
                          value={activeLayer.width}
                          onChange={(value) =>
                            updateLayerNumber(activeLayer.id, "width", value)
                          }
                        />
                        {activeLayer.type === "text" ? (
                          <NumberControl
                            id="layer-font-size"
                            label="Font size"
                            min={8}
                            max={160}
                            value={activeLayer.fontSize}
                            onChange={(value) =>
                              updateLayerNumber(activeLayer.id, "fontSize", value)
                            }
                          />
                        ) : (
                          <NumberControl
                            id="layer-height"
                            label="Height (%)"
                            min={1}
                            max={100 - activeLayer.y}
                            value={activeLayer.height}
                            onChange={(value) =>
                              updateLayerNumber(activeLayer.id, "height", value)
                            }
                          />
                        )}
                      </div>
                      {activeLayer.type === "button" ? (
                        <NumberControl
                          id="layer-button-font-size"
                          label="Button font size"
                          min={8}
                          max={60}
                          value={activeLayer.fontSize}
                          onChange={(value) =>
                            updateLayerNumber(activeLayer.id, "fontSize", value)
                          }
                        />
                      ) : null}
                      <div className="grid grid-cols-2 gap-2">
                        <NumberControl
                          id="layer-rotation"
                          label="Rotation (°)"
                          min={-180}
                          max={180}
                          value={activeLayer.rotation}
                          onChange={(value) =>
                            updateLayerTransform(activeLayer.id, "rotation", value)
                          }
                        />
                        <NumberControl
                          id="layer-opacity"
                          label="Opacity (%)"
                          min={0}
                          max={100}
                          value={activeLayer.opacity}
                          onChange={(value) =>
                            updateLayerTransform(activeLayer.id, "opacity", value)
                          }
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full text-red-700"
                        onClick={() => deleteCanvasLayer(activeLayer.id)}
                      >
                        Delete selected layer
                      </Button>
                    </section>
                  ) : (
                    <p className="rounded-lg border border-[#eadfce] bg-[#faf6ef] p-3 text-sm text-zinc-500">
                      Select a layer on the canvas or add text, an image, or a button.
                    </p>
                  )}

                  <MediaPicker
                    label="Background image (optional)"
                    value={draft.image_src}
                    assignedTo="homepage-slider-background"
                    bucketName="homepage-media"
                    onBusyChange={(busy) =>
                      setPendingUploads((current) =>
                        Math.max(0, current + (busy ? 1 : -1))
                      )
                    }
                    onChange={(value) => updateDraft("image_src", value)}
                  />
                </div>
              </div>

              {productLoadError ? (
                <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Product images could not be loaded: {productLoadError}
                </p>
              ) : null}
              {!productLoadError && products.length > 0 ? (
                <section className="space-y-3 rounded-lg bg-[#faf6ef] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[#2b2118]">Choose a product image</h3>
                      <p className="text-xs text-zinc-500">
                        Click product images to add them to the canvas. Add an empty image layer first to fill it instead.
                      </p>
                    </div>
                    <select
                      aria-label="Filter product images by category"
                      value={categoryFilter}
                      onChange={(event) => setCategoryFilter(event.target.value)}
                      className="h-9 rounded-md border border-[#eadfce] bg-white px-3 text-sm"
                    >
                      <option value="all">All categories</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {formatCategory(category)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid max-h-64 grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                    {categoryProducts.map((product) => {
                      const selected = draft.canvas_elements.some(
                        (element) =>
                          element.type === "image" &&
                          element.src === product.image_src
                      );
                      return (
                        <button
                          key={product.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => selectProductImage(product)}
                          className={`overflow-hidden rounded-lg border bg-white text-left transition hover:border-[#d0122d] ${
                            selected
                              ? "border-2 border-[#d0122d] ring-2 ring-[#d0122d]/20"
                              : "border-[#eadfce]"
                          }`}
                        >
                          <div className="relative aspect-[4/3] bg-white">
                            <Image
                              src={product.image_src}
                              alt={product.name}
                              fill
                              className="object-contain p-2"
                              sizes="160px"
                            />
                          </div>
                          <span className="block truncate px-2 py-1.5 text-xs text-[#2b2118]">
                            {product.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="slider-alt">Image description</Label>
                  <Input
                    id="slider-alt"
                    value={draft.alt}
                    onChange={(event) => updateDraft("alt", event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="slider-fit">Image fit</Label>
                  <select
                    id="slider-fit"
                    value={draft.fit}
                    onChange={(event) =>
                      updateDraft("fit", event.target.value as Slider["fit"])
                    }
                    className="h-10 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm"
                  >
                    <option value="cover">Cover</option>
                    <option value="contain">Contain</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="slider-order">Display order</Label>
                  <Input
                    id="slider-order"
                    type="number"
                    min="0"
                    step="1"
                    value={draft.sort_order}
                    onChange={(event) =>
                      updateDraft("sort_order", Number(event.target.value))
                    }
                  />
                </div>
                <label className="flex items-center gap-2 pt-6 text-sm text-[#2b2118]">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(event) => updateDraft("enabled", event.target.checked)}
                  />
                  Show on homepage
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving || pendingUploads > 0}>
                  {saving
                    ? "Saving…"
                    : pendingUploads > 0
                      ? "Uploading image…"
                      : draft.id
                        ? "Save changes"
                        : "Add slider"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving || pendingUploads > 0}
                  onClick={() => void saveSlide(true)}
                >
                  {saving ? "Publishing…" : "Use in live slider now"}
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
            </form>
          ) : null}

          <div className="overflow-x-auto rounded-xl border border-[#eadfce] bg-white">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#faf6ef] text-[#9b1020]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Item</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Order</th>
                  <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {slides.map((slide) => (
                  <tr key={slide.id} className="border-t border-[#eadfce]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <AdminThumb src={slide.image_src} alt={slide.alt || slide.title} />
                        <span>{slide.title || "Untitled slider"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {slide.enabled ? "Published" : "Hidden"}
                    </td>
                    <td className="px-4 py-3">{slide.sort_order}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="mr-3 text-[#d0122d] hover:underline disabled:opacity-50"
                        disabled={Boolean(draft) || saving || deleting}
                        onClick={() => startEditing(slide)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-red-700 hover:underline disabled:opacity-50"
                        disabled={Boolean(draft) || saving || deleting}
                        onClick={() => {
                          setError("");
                          setNotice("");
                          setDeleteTarget(slide);
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {slides.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-zinc-400">
                      No homepage sliders yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {deleteTarget ? (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
            >
              <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-slider-title"
                aria-describedby="delete-slider-description"
                className="w-full max-w-md rounded-xl border border-red-200 bg-white p-5 shadow-xl"
              >
                <h2 id="delete-slider-title" className="text-base font-semibold text-red-900">
                  Delete homepage slider?
                </h2>
                <p id="delete-slider-description" className="mt-2 text-sm text-zinc-600">
                  Delete “{deleteTarget.title}” permanently?
                </p>
                {error ? (
                  <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                ) : null}
                <div className="mt-5 flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={deleting}
                    onClick={() => setDeleteTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={deleting}
                    onClick={() => void deleteSlide()}
                  >
                    {deleting ? "Deleting…" : "Delete"}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function ColorControl({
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
    <label className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex h-10 items-center gap-2 rounded-lg border border-[#eadfce] bg-white px-2">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="size-7 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <span className="text-xs font-mono text-zinc-600">{value.toUpperCase()}</span>
      </div>
    </label>
  );
}

function NumberControl({
  id,
  label,
  min,
  max,
  value,
  onChange,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={Math.max(min, max)}
        step="1"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
