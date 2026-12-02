type SliderCanvasBase = {
  id: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  opacity: number;
  visible: boolean;
};

export type SliderCanvasElement =
  | {
      type: "text";
      content: string;
      fontSize: number;
      color: string;
      fontFamily: "serif" | "sans";
      fontWeight: "normal" | "bold";
      align: "left" | "center" | "right";
    } & SliderCanvasBase
  | {
      type: "image";
      src: string;
      alt: string;
      height: number;
      fit: "contain" | "cover";
    } & SliderCanvasBase
  | ({
      type: "button";
      content: string;
      href: string;
      height: number;
      fontSize: number;
      textColor: string;
      backgroundColor: string;
    } & SliderCanvasBase);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function boundedNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
) {
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? Math.min(max, Math.max(min, parsed))
    : fallback;
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}

function isValidDestination(value: string) {
  return (
    !value ||
    (value.startsWith("/") && !value.startsWith("//")) ||
    /^https?:\/\//i.test(value)
  );
}

function isSliderCanvasElement(value: unknown): value is SliderCanvasElement {
  if (!isRecord(value) || typeof value.id !== "string") return false;
  if (
    !["x", "y", "width"].every(
      (key) => typeof value[key] === "number" && Number.isFinite(value[key])
    )
  ) {
    return false;
  }

  if (value.type === "text") {
    return (
      typeof value.content === "string" &&
      typeof value.fontSize === "number" &&
      isHexColor(value.color) &&
      (value.fontFamily === "serif" || value.fontFamily === "sans") &&
      (value.fontWeight === "normal" || value.fontWeight === "bold") &&
      ["left", "center", "right"].includes(String(value.align))
    );
  }

  if (value.type === "image") {
    return (
      typeof value.src === "string" &&
      typeof value.alt === "string" &&
      typeof value.height === "number" &&
      (value.fit === "contain" || value.fit === "cover")
    );
  }

  if (value.type === "button") {
    return (
      typeof value.content === "string" &&
      typeof value.href === "string" &&
      typeof value.height === "number" &&
      typeof value.fontSize === "number" &&
      isHexColor(value.textColor) &&
      isHexColor(value.backgroundColor) &&
      isValidDestination(value.href)
    );
  }

  return false;
}

export function parseSliderCanvasElements(value: unknown): SliderCanvasElement[] {
  if (!Array.isArray(value)) return [];

  return value.filter(isSliderCanvasElement).map((element) => {
    const x = boundedNumber(element.x, 0, 0, 99);
    const y = boundedNumber(element.y, 0, 0, 99);
    const position = {
      x,
      y,
      width: boundedNumber(element.width, 1, 1, 100 - x),
      rotation: boundedNumber(element.rotation, 0, -180, 180),
      opacity: boundedNumber(element.opacity, 100, 0, 100),
      visible: typeof element.visible === "boolean" ? element.visible : true,
    };

    if (element.type === "image" || element.type === "button") {
      return {
        ...element,
        ...position,
        height: boundedNumber(element.height, 1, 1, 100 - y),
        ...(element.type === "button"
          ? { fontSize: boundedNumber(element.fontSize, 18, 8, 60) }
          : {}),
      };
    }

    return {
      ...element,
      ...position,
      fontSize: boundedNumber(element.fontSize, 24, 8, 160),
    };
  });
}

