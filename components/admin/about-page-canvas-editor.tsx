"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import Image from "@/components/media-image";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  safeAboutColor,
  type AboutPageCanvasLayer,
  type AboutPageContent,
  type AboutPageImageLayer,
  type AboutPageTextLayer,
  type AboutPageButtonLayer,
} from "@/lib/cms/about-page";

type Gesture = {
  id: string;
  pointerId: number;
  mode: "move" | "resize";
  clientX: number;
  clientY: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

function layerName(layer: AboutPageCanvasLayer) {
  if (layer.type === "image") return layer.alt || "Image";
  return layer.content || (layer.type === "button" ? "Button" : "Text");
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type CanvasImageOption = { name: string; src: string };

function CanvasImageOptions({
  images,
  selectedSrc,
  loading,
  onSelect,
}: {
  images: readonly CanvasImageOption[];
  selectedSrc: string;
  loading: boolean;
  onSelect: (image: CanvasImageOption) => void;
}) {
  if (loading) {
    return <p className="text-xs text-zinc-500">Loading flavour product images…</p>;
  }

  if (!images.length) {
    return (
      <p className="text-xs text-zinc-500">
        No flavour product images found. Upload an image above or add a flavour
        product first.
      </p>
    );
  }

  return (
    <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto">
      {images.map((image) => (
        <button
          key={`${image.src}-${image.name}`}
          type="button"
          title={image.name}
          aria-label={`Use ${image.name}`}
          aria-pressed={selectedSrc === image.src}
          onClick={() => onSelect(image)}
          className={`min-w-0 rounded-md border p-1 text-left transition hover:border-[#d0122d] ${
            selectedSrc === image.src
              ? "border-[#d0122d] ring-1 ring-[#d0122d]"
              : "border-zinc-200 bg-white"
          }`}
        >
          <span className="relative block aspect-square overflow-hidden rounded bg-[#faf6ef]">
            <Image
              src={image.src}
              alt={image.name}
              fill
              sizes="72px"
              className="object-contain p-1"
            />
          </span>
          <span className="mt-1 block truncate text-[10px] text-zinc-600">
            {image.name}
          </span>
        </button>
      ))}
    </div>
  );
}

export function AboutPageCanvasEditor({
  content,
  onChange,
  onImageBusyChange,
  assignedTo = "about-us",
  defaultImageAlt = "About page image",
  backgroundImageBucketName,
  imageOptions = [],
  imageOptionsError = "",
  imageOptionsLoading = false,
  showImageOptions = false,
  forceImageContain = false,
}: {
  content: AboutPageContent;
  onChange: (content: AboutPageContent) => void;
  onImageBusyChange: (busy: boolean) => void;
  assignedTo?: string;
  defaultImageAlt?: string;
  backgroundImageBucketName?: string;
  imageOptions?: readonly CanvasImageOption[];
  imageOptionsError?: string;
  imageOptionsLoading?: boolean;
  showImageOptions?: boolean;
  forceImageContain?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    () => content.hero.canvasElements[0]?.id ?? null
  );
  const canvasRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const elements = content.hero.canvasElements;
  const selected = elements.find((layer) => layer.id === selectedId);

  function updateLayer(
    id: string,
    update: (layer: AboutPageCanvasLayer) => AboutPageCanvasLayer
  ) {
    onChange({
      ...content,
      hero: {
        ...content.hero,
        canvasElements: elements.map((layer) =>
          layer.id === id ? update(layer) : layer
        ),
      },
    });
  }

  function updateSelectedText<K extends keyof AboutPageTextLayer>(
    key: K,
    value: AboutPageTextLayer[K]
  ) {
    if (selected?.type !== "text") return;
    updateLayer(selected.id, (layer) =>
      layer.type === "text" ? { ...layer, [key]: value } : layer
    );
  }

  function updateSelectedButton<K extends keyof AboutPageButtonLayer>(
    key: K,
    value: AboutPageButtonLayer[K]
  ) {
    if (selected?.type !== "button") return;
    updateLayer(selected.id, (layer) =>
      layer.type === "button" ? { ...layer, [key]: value } : layer
    );
  }

  function updateSelectedImage<K extends keyof AboutPageImageLayer>(
    key: K,
    value: AboutPageImageLayer[K]
  ) {
    if (selected?.type !== "image") return;
    updateLayer(selected.id, (layer) =>
      layer.type === "image" ? { ...layer, [key]: value } : layer
    );
  }

  function addText() {
    const layer: AboutPageTextLayer = {
      id: createId(),
      type: "text",
      content: "New text",
      x: 8,
      y: 75,
      width: 35,
      height: 15,
      fontSize: 24,
      color: content.theme.textColor,
      fontFamily: "sans",
      fontWeight: "bold",
      align: "left",
      italic: false,
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    onChange({ ...content, hero: { ...content.hero, canvasElements: [...elements, layer] } });
    setSelectedId(layer.id);
  }

  function addImage() {
    const defaultImage = imageOptions[0];
    const layer: AboutPageImageLayer = {
      id: createId(),
      type: "image",
      src: defaultImage?.src ?? "",
      alt: defaultImage?.name ?? defaultImageAlt,
      x: 68,
      y: 15,
      width: 24,
      height: 70,
      fit: forceImageContain ? "contain" : "cover",
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    onChange({ ...content, hero: { ...content.hero, canvasElements: [...elements, layer] } });
    setSelectedId(layer.id);
  }

  function addButton() {
    const layer: AboutPageButtonLayer = {
      id: createId(),
      type: "button",
      content: "Learn more",
      href: "/about-us",
      x: 8,
      y: 83,
      width: 24,
      height: 13,
      color: "#ffffff",
      backgroundColor: content.theme.accentColor,
      rotation: 0,
      opacity: 100,
      visible: true,
    };
    onChange({ ...content, hero: { ...content.hero, canvasElements: [...elements, layer] } });
    setSelectedId(layer.id);
  }

  function startGesture(
    event: ReactPointerEvent<HTMLElement>,
    layer: AboutPageCanvasLayer,
    mode: Gesture["mode"]
  ) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      id: layer.id,
      pointerId: event.pointerId,
      mode,
      clientX: event.clientX,
      clientY: event.clientY,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
    };
    setSelectedId(layer.id);
  }

  function moveGesture(event: ReactPointerEvent<HTMLElement>) {
    const gesture = gestureRef.current;
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!gesture || gesture.pointerId !== event.pointerId || !bounds?.width || !bounds.height) {
      return;
    }
    const dx = ((event.clientX - gesture.clientX) / bounds.width) * 100;
    const dy = ((event.clientY - gesture.clientY) / bounds.height) * 100;
    updateLayer(gesture.id, (layer) => {
      if (gesture.mode === "move") {
        return {
          ...layer,
          x: Math.max(0, Math.min(100 - layer.width, gesture.x + dx)),
          y: Math.max(0, Math.min(100 - layer.height, gesture.y + dy)),
        };
      }
      return {
        ...layer,
        width: Math.max(1, Math.min(100 - layer.x, gesture.width + dx)),
        height: Math.max(1, Math.min(100 - layer.y, gesture.height + dy)),
      };
    });
  }

  function moveOrder(id: string, direction: -1 | 1) {
    const index = elements.findIndex((layer) => layer.id === id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= elements.length) return;
    const nextElements = [...elements];
    [nextElements[index], nextElements[nextIndex]] = [
      nextElements[nextIndex],
      nextElements[index],
    ];
    onChange({ ...content, hero: { ...content.hero, canvasElements: nextElements } });
  }

  function removeSelected() {
    if (!selected) return;
    onChange({
      ...content,
      hero: {
        ...content.hero,
        canvasElements: elements.filter((layer) => layer.id !== selected.id),
      },
    });
    setSelectedId(null);
  }

  function duplicateSelected() {
    if (!selected) return;
    const copy: AboutPageCanvasLayer = {
      ...selected,
      id: createId(),
      x: Math.min(100 - selected.width, selected.x + 3),
      y: Math.min(100 - selected.height, selected.y + 3),
    };
    onChange({
      ...content,
      hero: {
        ...content.hero,
        canvasElements: [...elements, copy],
      },
    });
    setSelectedId(copy.id);
  }

  const selectedText = selected?.type === "text" ? selected : null;
  const selectedButton = selected?.type === "button" ? selected : null;
  const selectedImage = selected?.type === "image" ? selected : null;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,.8fr)]">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={addText}>Add text</Button>
          <Button type="button" size="sm" variant="outline" onClick={addImage}>Add image</Button>
          <Button type="button" size="sm" variant="outline" onClick={addButton}>Add button</Button>
        </div>
        <div
          ref={canvasRef}
          className="relative min-h-[180px] w-full overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-inner lg:min-h-0"
          style={{ aspectRatio: "4.1 / 1", containerType: "inline-size" }}
          onPointerMove={moveGesture}
          onPointerUp={() => { gestureRef.current = null; }}
          onPointerCancel={() => { gestureRef.current = null; }}
        >
          {content.hero.backgroundImage ? (
            <div className="absolute inset-y-0 right-0 w-[64%]">
              <Image
                src={content.hero.backgroundImage}
                alt={content.hero.backgroundImageAlt}
                fill
                quality={100}
                className={
                  forceImageContain
                    ? "object-contain object-right-bottom"
                    : "object-cover"
                }
                sizes="(min-width: 1280px) 32vw, 64vw"
              />
            </div>
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(90deg, ${safeAboutColor(content.theme.pageBackground, "#fff1f3")} 0%, ${safeAboutColor(content.theme.pageBackground, "#fff1f3")} 40%, ${safeAboutColor(content.hero.overlayColor, "#fff5f2")} 62%, transparent 100%)`,
              opacity: content.hero.overlayOpacity / 100,
            }}
          />
          {elements.map((layer, index) => layer.visible ? (
            <div
              key={layer.id}
              role="button"
              tabIndex={0}
              aria-label={`Select ${layerName(layer)}`}
              onPointerDown={(event) => startGesture(event, layer, "move")}
              onPointerMove={moveGesture}
              onPointerUp={() => { gestureRef.current = null; }}
              onPointerCancel={() => { gestureRef.current = null; }}
              className={`absolute touch-none select-none border ${
                selectedId === layer.id ? "z-30 border-blue-500" : "border-transparent hover:border-blue-300"
              }`}
              style={{
                left: `${layer.x}%`,
                top: `${layer.y}%`,
                width: `${layer.width}%`,
                height: `${layer.height}%`,
                opacity: layer.opacity / 100,
                transform: `rotate(${layer.rotation}deg)${
                  forceImageContain && layer.type === "image"
                    ? " scale(1.12)"
                    : ""
                }`,
                transformOrigin:
                  forceImageContain && layer.type === "image"
                    ? "center bottom"
                    : undefined,
                zIndex: selectedId === layer.id ? 50 : index + 10,
              }}
            >
              {layer.type === "image" ? (
                layer.src ? (
                  <Image
                    src={layer.src}
                    alt={layer.alt}
                    fill
                    quality={100}
                    className={
                      forceImageContain || layer.fit === "contain"
                        ? "pointer-events-none object-contain object-bottom"
                        : "pointer-events-none object-cover"
                    }
                    sizes={`(min-width: 1280px) ${Math.round(layer.width / 2)}vw, ${layer.width}vw`}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-white/80 p-2 text-center text-xs text-zinc-600">
                    Choose an image
                  </div>
                )
              ) : layer.type === "button" ? (
                <span
                  className="flex h-full w-full items-center justify-center rounded-full px-2 text-center text-xs font-semibold"
                  style={{ color: layer.color, backgroundColor: layer.backgroundColor }}
                >
                  {layer.content || "Button"}
                </span>
              ) : (
                <span
                  className="flex h-full w-full items-center overflow-hidden whitespace-pre-wrap break-words leading-tight"
                  style={{
                    color: layer.color,
                    fontSize: `clamp(10px, ${(layer.fontSize / 1280) * 100}cqw, ${layer.fontSize}px)`,
                    fontFamily: layer.fontFamily === "serif" ? "Georgia, serif" : "inherit",
                    fontWeight: layer.fontWeight,
                    fontStyle: layer.italic ? "italic" : "normal",
                    textAlign: layer.align,
                    justifyContent: layer.align === "center" ? "center" : layer.align === "right" ? "flex-end" : "flex-start",
                  }}
                >
                  {layer.content || "Text"}
                </span>
              )}
              <button
                type="button"
                aria-label={`Resize ${layerName(layer)}`}
                onPointerDown={(event) => startGesture(event, layer, "resize")}
                onPointerMove={moveGesture}
                onPointerUp={() => { gestureRef.current = null; }}
                onPointerCancel={() => { gestureRef.current = null; }}
                className="absolute -right-2 -bottom-2 size-3.5 touch-none rounded-sm border-2 border-white bg-blue-500 shadow"
                style={{ cursor: "nwse-resize" }}
              />
            </div>
          ) : null)}
        </div>
        <div className="space-y-1 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Layers</h3>
            <span className="text-xs text-zinc-500">{elements.length}</span>
          </div>
          {[...elements].reverse().map((layer) => (
            <div key={layer.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedId(layer.id)}
                className={`min-w-0 flex-1 truncate rounded px-2 py-1 text-left text-xs ${selectedId === layer.id ? "bg-white text-blue-700" : "hover:bg-white"}`}
              >
                {layer.type} · {layerName(layer)}
              </button>
              <button
                type="button"
                aria-label={`${layer.visible ? "Hide" : "Show"} ${layerName(layer)}`}
                onClick={() => updateLayer(layer.id, (item) => ({ ...item, visible: !item.visible }))}
                className="rounded px-2 py-1 text-xs hover:bg-white"
              >
                {layer.visible ? "Hide" : "Show"}
              </button>
              <button type="button" aria-label="Move layer forward" onClick={() => moveOrder(layer.id, 1)} className="rounded px-2 py-1 text-xs hover:bg-white">↑</button>
              <button type="button" aria-label="Move layer backward" onClick={() => moveOrder(layer.id, -1)} className="rounded px-2 py-1 text-xs hover:bg-white">↓</button>
            </div>
          ))}
        </div>
      </div>

      <aside className="space-y-4">
        <section className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <h3 className="text-sm font-semibold">Hero background</h3>
          <MediaPicker
            label="Background image"
            value={content.hero.backgroundImage}
            assignedTo={assignedTo}
            onBusyChange={onImageBusyChange}
            bucketName={backgroundImageBucketName}
            onChange={(backgroundImage) =>
              onChange({ ...content, hero: { ...content.hero, backgroundImage } })
            }
          />
          {showImageOptions && !selectedImage ? (
            <div className="space-y-2">
              <Label>Flavour product images</Label>
              {imageOptionsError ? (
                <p role="alert" className="text-xs text-red-700">
                  {imageOptionsError}
                </p>
              ) : (
                <CanvasImageOptions
                  images={imageOptions}
                  selectedSrc={content.hero.backgroundImage}
                  loading={imageOptionsLoading}
                  onSelect={(image) =>
                    onChange({
                      ...content,
                      hero: {
                        ...content.hero,
                        backgroundImage: image.src,
                        backgroundImageAlt: image.name,
                      },
                    })
                  }
                />
              )}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span>Overlay color</span>
              <Input
                type="color"
                value={content.hero.overlayColor}
                onChange={(event) => onChange({
                  ...content,
                  hero: { ...content.hero, overlayColor: event.target.value },
                })}
                className="h-9 cursor-pointer p-1"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span>Overlay opacity</span>
              <Input
                type="range"
                min={0}
                max={100}
                value={content.hero.overlayOpacity}
                onChange={(event) => onChange({
                  ...content,
                  hero: { ...content.hero, overlayOpacity: Number(event.target.value) },
                })}
              />
            </label>
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Selected layer</h3>
            {selected ? (
              <div className="flex gap-1">
                <Button type="button" size="sm" variant="outline" onClick={duplicateSelected}>
                  Duplicate
                </Button>
                <Button type="button" size="sm" variant="destructive" onClick={removeSelected}>
                  Delete
                </Button>
              </div>
            ) : null}
          </div>
          {selected ? (
            <>
              {selectedText ? (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="about-layer-text">Text</Label>
                    <textarea
                      id="about-layer-text"
                      value={selectedText.content}
                      onChange={(event) => updateSelectedText("content", event.target.value)}
                      rows={3}
                      className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs">
                      <span>Text color</span>
                      <Input type="color" value={selectedText.color} onChange={(event) => updateSelectedText("color", event.target.value)} className="h-9 cursor-pointer p-1" />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span>Font size</span>
                      <Input type="number" min={8} max={160} value={selectedText.fontSize} onChange={(event) => updateSelectedText("fontSize", Number(event.target.value) || 8)} />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs">
                      <span>Font</span>
                      <select value={selectedText.fontFamily} onChange={(event) => updateSelectedText("fontFamily", event.target.value === "serif" ? "serif" : "sans")} className="h-9 w-full rounded-md border bg-white px-2">
                        <option value="sans">Sans serif</option>
                        <option value="serif">Serif</option>
                      </select>
                    </label>
                    <label className="space-y-1 text-xs">
                      <span>Alignment</span>
                      <select value={selectedText.align} onChange={(event) => {
                        if (event.target.value === "left" || event.target.value === "center" || event.target.value === "right") updateSelectedText("align", event.target.value);
                      }} className="h-9 w-full rounded-md border bg-white px-2">
                        <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                      </select>
                    </label>
                  </div>
                  <div className="flex gap-4 text-xs">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={selectedText.fontWeight === "bold"} onChange={(event) => updateSelectedText("fontWeight", event.target.checked ? "bold" : "normal")} /> Bold</label>
                    <label className="flex items-center gap-2"><input type="checkbox" checked={selectedText.italic} onChange={(event) => updateSelectedText("italic", event.target.checked)} /> Italic</label>
                  </div>
                </>
              ) : null}
              {selectedButton ? (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="about-layer-button-text">Button text</Label>
                    <Input id="about-layer-button-text" value={selectedButton.content} onChange={(event) => updateSelectedButton("content", event.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="about-layer-button-link">Button link</Label>
                    <Input id="about-layer-button-link" value={selectedButton.href} onChange={(event) => updateSelectedButton("href", event.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs"><span>Text color</span><Input type="color" value={selectedButton.color} onChange={(event) => updateSelectedButton("color", event.target.value)} className="h-9 cursor-pointer p-1" /></label>
                    <label className="space-y-1 text-xs"><span>Button color</span><Input type="color" value={selectedButton.backgroundColor} onChange={(event) => updateSelectedButton("backgroundColor", event.target.value)} className="h-9 cursor-pointer p-1" /></label>
                  </div>
                </>
              ) : null}
              {selectedImage ? (
                <>
                  <MediaPicker
                    label="Layer image"
                    value={selectedImage.src}
                    assignedTo={assignedTo}
                    onBusyChange={onImageBusyChange}
                    onChange={(src) => updateSelectedImage("src", src)}
                  />
                  {showImageOptions ? (
                    <div className="space-y-2">
                      <Label>Flavour product images</Label>
                      {imageOptionsError ? (
                        <p role="alert" className="text-xs text-red-700">
                          {imageOptionsError}
                        </p>
                      ) : (
                        <CanvasImageOptions
                          images={imageOptions}
                          selectedSrc={selectedImage.src}
                          loading={imageOptionsLoading}
                          onSelect={(image) =>
                            updateLayer(selectedImage.id, (layer) =>
                              layer.type === "image"
                                ? { ...layer, src: image.src, alt: image.name }
                                : layer
                            )
                          }
                        />
                      )}
                    </div>
                  ) : null}
                  <div className="space-y-1">
                    <Label htmlFor="about-layer-image-alt">Image description</Label>
                    <Input id="about-layer-image-alt" value={selectedImage.alt} onChange={(event) => updateSelectedImage("alt", event.target.value)} />
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={forceImageContain || selectedImage.fit === "contain"}
                      disabled={forceImageContain}
                      onChange={(event) => updateSelectedImage("fit", event.target.checked ? "contain" : "cover")}
                    />
                    Contain image
                  </label>
                </>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                {([
                  ["x", "Left", 0, 100],
                  ["y", "Top", 0, 100],
                  ["width", "Width", 1, 100],
                  ["height", "Height", 1, 100],
                  ["rotation", "Rotation", -180, 180],
                  ["opacity", "Opacity", 0, 100],
                ] as const).map(([key, label, minimum, maximum]) => {
                  const min = key === "width" || key === "height" ? 1 : minimum;
                  const max =
                    key === "x"
                      ? 100 - selected.width
                      : key === "y"
                        ? 100 - selected.height
                        : key === "width"
                          ? 100 - selected.x
                          : key === "height"
                            ? 100 - selected.y
                            : maximum;
                  return (
                    <label key={key} className="space-y-1 text-xs">
                      <span>{label}</span>
                      <Input
                        type="number"
                        min={min}
                        max={max}
                        value={Math.round(selected[key])}
                        onChange={(event) => updateLayer(selected.id, (layer) => ({
                          ...layer,
                          [key]: Math.min(max, Math.max(min, Number(event.target.value) || 0)),
                        }))}
                      />
                    </label>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-500">Select a canvas layer to edit its properties.</p>
          )}
        </section>
      </aside>
    </div>
  );
}
