"use client";

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { MediaPicker } from "@/components/admin/media-picker";
import Image from "@/components/media-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  defaultMarcafeHeroTemplate,
  safeHeroColor,
  type MarcafeHeroCanvasElement,
  type MarcafeHeroImageLayer,
  type MarcafeHeroTemplateDraft,
  type MarcafeHeroTextLayer,
} from "@/lib/cms/marcafe-hero";

export type MarcafeProductImage = {
  id: string;
  name: string;
  category: string;
  image_src: string;
};

type Gesture = {
  id: string;
  pointerId: number;
  mode: "move" | "resize";
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
};

function createLayerId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function layerLabel(layer: MarcafeHeroCanvasElement) {
  if (layer.type === "image") return layer.alt || "Product image";
  if (layer.role) {
    return layer.role.charAt(0).toUpperCase() + layer.role.slice(1);
  }
  return layer.content || "Text layer";
}

function CanvasElement({
  layer,
  index,
  selected,
  onStart,
  onMove,
  onStop,
}: {
  layer: MarcafeHeroCanvasElement;
  index: number;
  selected: boolean;
  onStart: (
    event: ReactPointerEvent<HTMLElement>,
    layer: MarcafeHeroCanvasElement,
    mode: Gesture["mode"]
  ) => void;
  onMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onStop: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Select ${layerLabel(layer)}`}
      onPointerDown={(event) => onStart(event, layer, "move")}
      onPointerMove={onMove}
      onPointerUp={onStop}
      onPointerCancel={onStop}
      className={`absolute touch-none select-none border ${
        selected
          ? "z-30 border-blue-500 shadow-[0_0_0_1px_rgba(59,130,246,0.2)]"
          : "border-transparent hover:z-20 hover:border-blue-300"
      }`}
      style={{
        left: `${layer.x}%`,
        top: `${layer.y}%`,
        width: `${layer.width}%`,
        height: `${layer.height}%`,
        opacity: layer.opacity / 100,
        transform: `rotate(${layer.rotation}deg)`,
        zIndex: selected ? 100 : index + 10,
        cursor: "move",
      }}
      onClick={() => undefined}
    >
      {layer.type === "image" ? (
        layer.src ? (
          <Image
            src={layer.src}
            alt={layer.alt}
            fill
            className={
              layer.fit === "contain"
                ? "pointer-events-none object-contain drop-shadow-[0_12px_18px_rgba(54,35,22,0.3)]"
                : "pointer-events-none object-cover"
            }
            sizes="(min-width: 1280px) 15vw, 22vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center border border-dashed border-blue-400 bg-white/80 p-2 text-center text-xs text-zinc-600">
            Choose an image in the properties panel
          </div>
        )
      ) : (
        <div
          className="flex h-full w-full items-center overflow-hidden whitespace-pre-wrap break-words leading-tight"
          style={{
            color: safeHeroColor(layer.color, "#2b2118"),
            fontSize: `clamp(12px, ${(layer.fontSize / 1440) * 100}cqw, ${layer.fontSize}px)`,
            fontFamily: layer.fontFamily === "serif" ? "Georgia, serif" : "inherit",
            fontWeight: layer.fontWeight,
            textAlign: layer.align,
            justifyContent:
              layer.align === "center"
                ? "center"
                : layer.align === "right"
                  ? "flex-end"
                  : "flex-start",
          }}
        >
          {layer.content || "Text"}
        </div>
      )}
      <button
        type="button"
        aria-label={`Resize ${layerLabel(layer)}`}
        onPointerDown={(event) => onStart(event, layer, "resize")}
        onPointerMove={onMove}
        onPointerUp={onStop}
        onPointerCancel={onStop}
        className="absolute -right-2 -bottom-2 size-3.5 touch-none rounded-sm border-2 border-white bg-blue-500 shadow"
        style={{ cursor: "nwse-resize" }}
      />
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs text-zinc-500">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={1}
        value={Math.round(value)}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
      />
    </div>
  );
}

export function MarcafeHeroCanvasEditor({
  draft,
  onUpdate,
  products,
  productsLoading,
  productsError,
  imageBusy,
  onImageBusyChange,
}: {
  draft: MarcafeHeroTemplateDraft;
  onUpdate: (
    update: (current: MarcafeHeroTemplateDraft) => MarcafeHeroTemplateDraft
  ) => void;
  products: MarcafeProductImage[];
  productsLoading: boolean;
  productsError: string;
  imageBusy: boolean;
  onImageBusyChange: (busy: boolean) => void;
}) {
  const [selectedLayerId, setSelectedLayerId] = useState(
    () => draft.canvas_elements.find((layer) => layer.type === "text")?.id ?? null
  );
  const [productSearch, setProductSearch] = useState("");
  const [productCategory, setProductCategory] = useState("all");
  const canvasRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort(),
    [products]
  );
  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLocaleLowerCase();
    return products.filter((product) => {
      if (productCategory !== "all" && product.category !== productCategory) {
        return false;
      }
      return !query || product.name.toLocaleLowerCase().includes(query);
    });
  }, [productCategory, productSearch, products]);
  const selectedLayer = draft.canvas_elements.find(
    (layer) => layer.id === selectedLayerId
  );

  function updateLayer(
    id: string,
    update: (layer: MarcafeHeroCanvasElement) => MarcafeHeroCanvasElement
  ) {
    onUpdate((current) => ({
      ...current,
      canvas_elements: current.canvas_elements.map((layer) =>
        layer.id === id ? update(layer) : layer
      ),
    }));
  }

  function updateTextLayer(
    id: string,
    update: (layer: MarcafeHeroTextLayer) => MarcafeHeroTextLayer
  ) {
    onUpdate((current) => {
      const currentLayer = current.canvas_elements.find(
        (layer) => layer.id === id
      );
      if (!currentLayer || currentLayer.type !== "text") return current;
      const updatedLayer = update(currentLayer);
      const next = {
        ...current,
        canvas_elements: current.canvas_elements.map((layer) =>
          layer.id === id ? updatedLayer : layer
        ),
      };

      if (updatedLayer.role === "eyebrow") next.eyebrow = updatedLayer.content;
      if (updatedLayer.role === "title") next.title = updatedLayer.content;
      if (updatedLayer.role === "description") {
        next.description = updatedLayer.content;
      }
      if (updatedLayer.role === "eyebrow") {
        next.eyebrow_color = updatedLayer.color;
      } else {
        next.text_color = updatedLayer.color;
      }
      return next;
    });
  }

  function addProductImage(product: MarcafeProductImage) {
    const imageCount = draft.canvas_elements.filter(
      (layer) => layer.type === "image"
    ).length;
    const layer: MarcafeHeroImageLayer = {
      id: createLayerId(),
      type: "image",
      src: product.image_src,
      alt: product.name,
      x: Math.min(82, 68 + (imageCount % 4) * 5),
      y: Math.min(18, 8 + (imageCount % 4) * 4),
      width: 14,
      height: 72,
      fit: "contain",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    onUpdate((current) => ({
      ...current,
      canvas_elements: [...current.canvas_elements, layer],
    }));
    setSelectedLayerId(layer.id);
  }

  function addEmptyImageLayer() {
    const layer: MarcafeHeroImageLayer = {
      id: createLayerId(),
      type: "image",
      src: "",
      alt: "Marcafé product",
      x: 70,
      y: 12,
      width: 16,
      height: 72,
      fit: "contain",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    onUpdate((current) => ({
      ...current,
      canvas_elements: [...current.canvas_elements, layer],
    }));
    setSelectedLayerId(layer.id);
  }

  function addTextLayer() {
    const layer: MarcafeHeroTextLayer = {
      id: createLayerId(),
      type: "text",
      content: "New text",
      x: 8,
      y: 70,
      width: 35,
      height: 16,
      fontSize: 28,
      color: draft.text_color,
      fontFamily: "sans",
      fontWeight: "bold",
      align: "left",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    onUpdate((current) => ({
      ...current,
      canvas_elements: [...current.canvas_elements, layer],
    }));
    setSelectedLayerId(layer.id);
  }

  function duplicateLayer(id: string) {
    const layer = draft.canvas_elements.find((item) => item.id === id);
    if (!layer) return;
    const copy = {
      ...layer,
      id: createLayerId(),
      x: Math.min(100 - layer.width, layer.x + 3),
      y: Math.min(100 - layer.height, layer.y + 3),
    };
    onUpdate((current) => ({
      ...current,
      canvas_elements: [...current.canvas_elements, copy],
    }));
    setSelectedLayerId(copy.id);
  }

  function deleteLayer(id: string) {
    onUpdate((current) => ({
      ...current,
      canvas_elements: current.canvas_elements.filter((layer) => layer.id !== id),
    }));
    setSelectedLayerId(null);
  }

  function moveLayerOrder(id: string, direction: -1 | 1) {
    onUpdate((current) => {
      const index = current.canvas_elements.findIndex((layer) => layer.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.canvas_elements.length) {
        return current;
      }
      const elements = [...current.canvas_elements];
      [elements[index], elements[nextIndex]] = [elements[nextIndex], elements[index]];
      return { ...current, canvas_elements: elements };
    });
  }

  function changeTransform(
    id: string,
    key: "x" | "y" | "width" | "height" | "rotation" | "opacity",
    rawValue: number
  ) {
    updateLayer(id, (layer) => {
      const value = Number.isFinite(rawValue) ? rawValue : 0;
      if (key === "x") {
        return { ...layer, x: Math.max(0, Math.min(100 - layer.width, value)) };
      }
      if (key === "y") {
        return { ...layer, y: Math.max(0, Math.min(100 - layer.height, value)) };
      }
      if (key === "width") {
        return { ...layer, width: Math.max(1, Math.min(100 - layer.x, value)) };
      }
      if (key === "height") {
        return { ...layer, height: Math.max(1, Math.min(100 - layer.y, value)) };
      }
      if (key === "rotation") {
        return { ...layer, rotation: Math.max(-180, Math.min(180, value)) };
      }
      return { ...layer, opacity: Math.max(0, Math.min(100, value)) };
    });
  }

  function startGesture(
    event: ReactPointerEvent<HTMLElement>,
    layer: MarcafeHeroCanvasElement,
    mode: Gesture["mode"]
  ) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      id: layer.id,
      pointerId: event.pointerId,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      startWidth: layer.width,
      startHeight: layer.height,
    };
    setSelectedLayerId(layer.id);
  }

  function moveGesture(event: ReactPointerEvent<HTMLElement>) {
    const gesture = gestureRef.current;
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (
      !gesture ||
      gesture.pointerId !== event.pointerId ||
      !bounds?.width ||
      !bounds.height
    ) {
      return;
    }

    const deltaX = ((event.clientX - gesture.startClientX) / bounds.width) * 100;
    const deltaY = ((event.clientY - gesture.startClientY) / bounds.height) * 100;
    updateLayer(gesture.id, (layer) => {
      if (gesture.mode === "move") {
        return {
          ...layer,
          x: Math.max(0, Math.min(100 - layer.width, gesture.startX + deltaX)),
          y: Math.max(0, Math.min(100 - layer.height, gesture.startY + deltaY)),
        };
      }
      return {
        ...layer,
        width: Math.max(1, Math.min(100 - layer.x, gesture.startWidth + deltaX)),
        height: Math.max(1, Math.min(100 - layer.y, gesture.startHeight + deltaY)),
      };
    });
  }

  function stopGesture() {
    gestureRef.current = null;
  }

  function editSelectedText<K extends keyof Pick<
    MarcafeHeroTextLayer,
    "content" | "fontSize" | "color" | "fontFamily" | "fontWeight" | "align"
  >>(key: K, value: MarcafeHeroTextLayer[K]) {
    if (!selectedLayer || selectedLayer.type !== "text") return;
    updateTextLayer(selectedLayer.id, (layer) => ({ ...layer, [key]: value }));
  }

  function toggleVisibility(layer: MarcafeHeroCanvasElement) {
    updateLayer(layer.id, (current) => ({
      ...current,
      visible: !current.visible,
    }));
  }

  const selectedImage =
    selectedLayer?.type === "image" ? selectedLayer : undefined;
  const selectedText =
    selectedLayer?.type === "text" ? selectedLayer : undefined;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={addTextLayer}>
            Add text layer
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={addEmptyImageLayer}
          >
            Upload image
          </Button>
        </div>

        <div
          ref={canvasRef}
          data-marcafe-canvas
          className="relative min-h-[190px] w-full overflow-hidden rounded-lg border border-[#c6c6c6] shadow-inner"
          style={{
            aspectRatio: "5 / 1",
            containerType: "inline-size",
            background: `linear-gradient(112deg, ${safeHeroColor(
              draft.background_start,
              defaultMarcafeHeroTemplate.background_start
            )}, ${safeHeroColor(
              draft.background_end,
              defaultMarcafeHeroTemplate.background_end
            )})`,
          }}
          onPointerMove={moveGesture}
          onPointerUp={stopGesture}
          onPointerCancel={stopGesture}
        >
          <div className="pointer-events-none absolute -top-20 left-[12%] size-52 rounded-full bg-white/45 blur-3xl" />
          <div className="pointer-events-none absolute -right-12 bottom-0 size-56 rounded-full bg-[#d0122d]/5 blur-3xl" />
          {draft.canvas_elements.map((layer, index) =>
            layer.visible ? (
              <CanvasElement
                key={layer.id}
                layer={layer}
                index={index}
                selected={layer.id === selectedLayerId}
                onStart={startGesture}
                onMove={moveGesture}
                onStop={stopGesture}
              />
            ) : null
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_230px]">
          <section className="space-y-3 rounded-lg border border-[#d7d7d7] bg-[#f7f7f7] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#2b2118]">Marcafé product images</h3>
                <p className="text-xs text-zinc-500">Select a product image to add it to the canvas.</p>
              </div>
              <select
                aria-label="Filter product image category"
                value={productCategory}
                onChange={(event) => setProductCategory(event.target.value)}
                className="h-8 rounded-md border border-[#d3d3d3] bg-white px-2 text-xs"
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <Input
              aria-label="Search Marcafé products"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              placeholder="Search products…"
              className="h-8 text-xs"
            />
            {productsError ? (
              <p role="alert" className="rounded-md bg-red-50 px-2 py-1.5 text-xs text-red-700">
                {productsError}
              </p>
            ) : productsLoading ? (
              <p role="status" className="py-4 text-center text-xs text-zinc-500">
                Loading Marcafé product images…
              </p>
            ) : filteredProducts.length ? (
              <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addProductImage(product)}
                    className="overflow-hidden rounded-md border border-[#dedede] bg-white text-left transition hover:border-blue-500 hover:shadow-sm"
                  >
                    <span className="relative block aspect-square bg-[#f5f2ee]">
                      <Image
                        src={product.image_src}
                        alt={product.name}
                        fill
                        className="object-contain p-2"
                        sizes="120px"
                      />
                    </span>
                    <span className="block truncate px-2 py-1.5 text-[11px] font-medium text-zinc-700">
                      {product.name}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-xs text-zinc-500">
                No Marcafé product images match this search.
              </p>
            )}
          </section>

          <section className="space-y-2 rounded-lg border border-[#d7d7d7] bg-[#f7f7f7] p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#2b2118]">Layers</h3>
              <span className="text-xs text-zinc-500">{draft.canvas_elements.length}</span>
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {[...draft.canvas_elements].reverse().map((layer) => (
                <div
                  key={layer.id}
                  className={`flex items-center gap-1 rounded-md border p-1 ${
                    selectedLayerId === layer.id
                      ? "border-blue-500 bg-white"
                      : "border-transparent hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedLayerId(layer.id)}
                    className="min-w-0 flex-1 truncate px-1 text-left text-xs text-zinc-700"
                  >
                    {layer.type === "image" ? "Image · " : "Text · "}
                    {layerLabel(layer)}
                  </button>
                  <button
                    type="button"
                    aria-label={`${layer.visible ? "Hide" : "Show"} ${layerLabel(layer)}`}
                    onClick={() => toggleVisibility(layer)}
                    className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                  >
                    {layer.visible ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${layerLabel(layer)} forward`}
                    onClick={() => moveLayerOrder(layer.id, 1)}
                    className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${layerLabel(layer)} backward`}
                    onClick={() => moveLayerOrder(layer.id, -1)}
                    className="rounded px-1.5 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100"
                  >
                    ↓
                  </button>
                </div>
              ))}
              {draft.canvas_elements.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">No layers yet.</p>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <aside className="space-y-4">
        <section className="space-y-3 rounded-lg border border-[#d7d7d7] bg-[#f7f7f7] p-3">
          <h3 className="text-sm font-semibold text-[#2b2118]">Canvas</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="marcafe-background-start" className="text-xs">Background start</Label>
              <Input
                id="marcafe-background-start"
                type="color"
                value={safeHeroColor(
                  draft.background_start,
                  defaultMarcafeHeroTemplate.background_start
                )}
                onChange={(event) =>
                  onUpdate((current) => ({
                    ...current,
                    background_start: event.target.value,
                  }))
                }
                className="h-9 cursor-pointer p-1"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="marcafe-background-end" className="text-xs">Background end</Label>
              <Input
                id="marcafe-background-end"
                type="color"
                value={safeHeroColor(
                  draft.background_end,
                  defaultMarcafeHeroTemplate.background_end
                )}
                onChange={(event) =>
                  onUpdate((current) => ({
                    ...current,
                    background_end: event.target.value,
                  }))
                }
                className="h-9 cursor-pointer p-1"
              />
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-500">
            Drag objects on the canvas. Drag the blue corner to resize; use the layer controls to arrange or hide them.
          </p>
        </section>

        <section className="space-y-3 rounded-lg border border-[#d7d7d7] bg-[#f7f7f7] p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#2b2118]">Selected layer</h3>
            {selectedLayer ? (
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => duplicateLayer(selectedLayer.id)}
                >
                  Duplicate
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => deleteLayer(selectedLayer.id)}
                >
                  Delete
                </Button>
              </div>
            ) : null}
          </div>
          {selectedLayer ? (
            <>
              {selectedImage ? (
                <>
                  <MediaPicker
                    label="Image source"
                    value={selectedImage.src}
                    assignedTo="marcafe-hero-layer"
                    onBusyChange={onImageBusyChange}
                    onChange={(src) =>
                      updateLayer(selectedImage.id, (layer) =>
                        layer.type === "image" ? { ...layer, src } : layer
                      )
                    }
                  />
                  <div className="space-y-1">
                    <Label htmlFor="marcafe-layer-alt" className="text-xs">Image description</Label>
                    <Input
                      id="marcafe-layer-alt"
                      value={selectedImage.alt}
                      onChange={(event) =>
                        updateLayer(selectedImage.id, (layer) =>
                          layer.type === "image"
                            ? { ...layer, alt: event.target.value }
                            : layer
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="marcafe-image-fit" className="text-xs">Image fit</Label>
                    <select
                      id="marcafe-image-fit"
                      value={selectedImage.fit}
                      onChange={(event) =>
                        updateLayer(selectedImage.id, (layer) =>
                          layer.type === "image"
                            ? {
                                ...layer,
                                fit: event.target.value === "cover" ? "cover" : "contain",
                              }
                            : layer
                        )
                      }
                      className="h-9 w-full rounded-md border border-[#d3d3d3] bg-white px-2 text-sm"
                    >
                      <option value="contain">Contain</option>
                      <option value="cover">Cover</option>
                    </select>
                  </div>
                </>
              ) : null}
              {selectedText ? (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="marcafe-layer-text" className="text-xs">Text</Label>
                    <textarea
                      id="marcafe-layer-text"
                      rows={3}
                      value={selectedText.content}
                      onChange={(event) =>
                        editSelectedText("content", event.target.value)
                      }
                      className="w-full rounded-md border border-[#d3d3d3] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="marcafe-layer-color" className="text-xs">Text color</Label>
                      <Input
                        id="marcafe-layer-color"
                        type="color"
                        value={safeHeroColor(selectedText.color, "#2b2118")}
                        onChange={(event) =>
                          editSelectedText("color", event.target.value)
                        }
                        className="h-9 cursor-pointer p-1"
                      />
                    </div>
                    <NumberField
                      id="marcafe-layer-font-size"
                      label="Font size"
                      min={8}
                      max={160}
                      value={selectedText.fontSize}
                      onChange={(value) =>
                        editSelectedText("fontSize", Math.max(8, Math.min(160, value)))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="marcafe-layer-font" className="text-xs">Font</Label>
                      <select
                        id="marcafe-layer-font"
                        value={selectedText.fontFamily}
                        onChange={(event) =>
                          editSelectedText(
                            "fontFamily",
                            event.target.value === "serif" ? "serif" : "sans"
                          )
                        }
                        className="h-9 w-full rounded-md border border-[#d3d3d3] bg-white px-2 text-sm"
                      >
                        <option value="serif">Serif</option>
                        <option value="sans">Sans serif</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="marcafe-layer-align" className="text-xs">Alignment</Label>
                      <select
                        id="marcafe-layer-align"
                        value={selectedText.align}
                        onChange={(event) => {
                          const align =
                            event.target.value === "center" ||
                            event.target.value === "right"
                              ? event.target.value
                              : "left";
                          editSelectedText("align", align);
                        }}
                        className="h-9 w-full rounded-md border border-[#d3d3d3] bg-white px-2 text-sm"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-700">
                    <input
                      type="checkbox"
                      checked={selectedText.fontWeight === "bold"}
                      onChange={(event) =>
                        editSelectedText(
                          "fontWeight",
                          event.target.checked ? "bold" : "normal"
                        )
                      }
                    />
                    Bold
                  </label>
                </>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  id="marcafe-layer-x"
                  label="X position (%)"
                  min={0}
                  max={100 - selectedLayer.width}
                  value={selectedLayer.x}
                  onChange={(value) => changeTransform(selectedLayer.id, "x", value)}
                />
                <NumberField
                  id="marcafe-layer-y"
                  label="Y position (%)"
                  min={0}
                  max={100 - selectedLayer.height}
                  value={selectedLayer.y}
                  onChange={(value) => changeTransform(selectedLayer.id, "y", value)}
                />
                <NumberField
                  id="marcafe-layer-width"
                  label="Width (%)"
                  min={1}
                  max={100 - selectedLayer.x}
                  value={selectedLayer.width}
                  onChange={(value) => changeTransform(selectedLayer.id, "width", value)}
                />
                <NumberField
                  id="marcafe-layer-height"
                  label="Height (%)"
                  min={1}
                  max={100 - selectedLayer.y}
                  value={selectedLayer.height}
                  onChange={(value) => changeTransform(selectedLayer.id, "height", value)}
                />
                <NumberField
                  id="marcafe-layer-rotation"
                  label="Rotation (°)"
                  min={-180}
                  max={180}
                  value={selectedLayer.rotation}
                  onChange={(value) => changeTransform(selectedLayer.id, "rotation", value)}
                />
                <NumberField
                  id="marcafe-layer-opacity"
                  label="Opacity (%)"
                  min={0}
                  max={100}
                  value={selectedLayer.opacity}
                  onChange={(value) => changeTransform(selectedLayer.id, "opacity", value)}
                />
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-500">Select a layer on the canvas or in the layer list.</p>
          )}
          {imageBusy ? (
            <p role="status" className="text-xs text-zinc-500">Uploading image…</p>
          ) : null}
        </section>

        <div className="space-y-2">
          <Label htmlFor="marcafe-template-name">Template name</Label>
          <Input
            id="marcafe-template-name"
            required
            value={draft.name}
            onChange={(event) =>
              onUpdate((current) => ({ ...current, name: event.target.value }))
            }
          />
        </div>
      </aside>
    </div>
  );
}
