export type MarcafeHeroTextRole = "eyebrow" | "title" | "description";

type MarcafeHeroCanvasBase = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
};

export type MarcafeHeroImageLayer = MarcafeHeroCanvasBase & {
  type: "image";
  src: string;
  alt: string;
  fit: "contain" | "cover";
};

export type MarcafeHeroTextLayer = MarcafeHeroCanvasBase & {
  type: "text";
  role?: MarcafeHeroTextRole;
  content: string;
  fontSize: number;
  color: string;
  fontFamily: "serif" | "sans";
  fontWeight: "normal" | "bold";
  align: "left" | "center" | "right";
};

export type MarcafeHeroCanvasElement =
  | MarcafeHeroImageLayer
  | MarcafeHeroTextLayer;

export type MarcafeHeroTemplate = {
  id: string;
  name: string;
  eyebrow: string;
  title: string;
  description: string;
  background_start: string;
  background_end: string;
  text_color: string;
  eyebrow_color: string;
  left_image_src: string;
  left_image_alt: string;
  left_x: number;
  left_y: number;
  left_width: number;
  left_height: number;
  right_image_src: string;
  right_image_alt: string;
  right_x: number;
  right_y: number;
  right_width: number;
  right_height: number;
  canvas_elements: MarcafeHeroCanvasElement[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MarcafeHeroTemplateDraft = Omit<
  MarcafeHeroTemplate,
  "id" | "created_at" | "updated_at"
>;

export const defaultMarcafeHeroCanvasElements: MarcafeHeroCanvasElement[] = [
  {
    id: "eyebrow",
    type: "text",
    role: "eyebrow",
    content: "PROKRATE COLLECTION",
    x: 5,
    y: 12,
    width: 58,
    height: 12,
    fontSize: 13,
    color: "#d0122d",
    fontFamily: "sans",
    fontWeight: "bold",
    align: "left",
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "title",
    type: "text",
    role: "title",
    content: "Roasted Coffee Product",
    x: 5,
    y: 27,
    width: 60,
    height: 26,
    fontSize: 52,
    color: "#2b2118",
    fontFamily: "serif",
    fontWeight: "bold",
    align: "left",
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "description",
    type: "text",
    role: "description",
    content:
      "Italian roasted beans and pods for espresso bars, offices, and home — packed for flavour, consistency, and a counter that looks the part.",
    x: 5,
    y: 56,
    width: 58,
    height: 28,
    fontSize: 17,
    color: "#2b2118",
    fontFamily: "sans",
    fontWeight: "normal",
    align: "left",
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "left-image",
    type: "image",
    src: "/images/hero-coffee-idillio.png",
    alt: "Marcafé Idillio roasted coffee beans",
    x: 72,
    y: 42,
    width: 12,
    height: 58,
    fit: "contain",
    rotation: 0,
    opacity: 100,
    visible: true,
  },
  {
    id: "right-image",
    type: "image",
    src: "/images/hero-coffee-classico.png",
    alt: "Caffè Bellini Espresso Grande",
    x: 84,
    y: 2,
    width: 14,
    height: 96,
    fit: "contain",
    rotation: 0,
    opacity: 100,
    visible: true,
  },
];

export const defaultMarcafeHeroTemplate: MarcafeHeroTemplate = {
  id: "",
  name: "Default Coffee Hero",
  eyebrow: "PROKRATE COLLECTION",
  title: "Roasted Coffee Product",
  description:
    "Italian roasted beans and pods for espresso bars, offices, and home — packed for flavour, consistency, and a counter that looks the part.",
  background_start: "#f6e8df",
  background_end: "#fff1f3",
  text_color: "#2b2118",
  eyebrow_color: "#d0122d",
  left_image_src: "/images/hero-coffee-idillio.png",
  left_image_alt: "Marcafé Idillio roasted coffee beans",
  left_x: 72,
  left_y: 42,
  left_width: 12,
  left_height: 58,
  right_image_src: "/images/hero-coffee-classico.png",
  right_image_alt: "Caffè Bellini Espresso Grande",
  right_x: 84,
  right_y: 2,
  right_width: 14,
  right_height: 96,
  canvas_elements: defaultMarcafeHeroCanvasElements,
  is_active: false,
  created_at: "",
  updated_at: "",
};

export function safeHeroColor(value: string, fallback: string) {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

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
    ? Math.max(min, Math.min(max, parsed))
    : fallback;
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

export function parseMarcafeHeroCanvasElements(
  value: unknown
): MarcafeHeroCanvasElement[] | null {
  if (!Array.isArray(value)) return null;

  return value.flatMap<MarcafeHeroCanvasElement>((item, index) => {
    if (!isRecord(item) || (item.type !== "image" && item.type !== "text")) {
      return [];
    }

    const x = boundedNumber(item.x, 0, 0, 99);
    const y = boundedNumber(item.y, 0, 0, 99);
    const base: MarcafeHeroCanvasBase = {
      id: stringValue(item.id, `${item.type}-${index}`),
      x,
      y,
      width: boundedNumber(item.width, 20, 1, 100 - x),
      height: boundedNumber(item.height, 20, 1, 100 - y),
      rotation: boundedNumber(item.rotation, 0, -180, 180),
      opacity: boundedNumber(item.opacity, 100, 0, 100),
      visible: typeof item.visible === "boolean" ? item.visible : true,
    };

    if (item.type === "image") {
      return [
        {
          ...base,
          type: "image",
          src: stringValue(item.src, ""),
          alt: stringValue(item.alt, "Marcafé product"),
          fit: item.fit === "cover" ? "cover" : "contain",
        },
      ];
    }

    const role =
      item.role === "eyebrow" ||
      item.role === "title" ||
      item.role === "description"
        ? item.role
        : undefined;

    return [
      {
        ...base,
        type: "text",
        ...(role ? { role } : {}),
        content: stringValue(item.content, ""),
        fontSize: boundedNumber(item.fontSize, 24, 8, 160),
        color: safeHeroColor(stringValue(item.color, "#2b2118"), "#2b2118"),
        fontFamily: item.fontFamily === "serif" ? "serif" : "sans",
        fontWeight: item.fontWeight === "bold" ? "bold" : "normal",
        align:
          item.align === "center" || item.align === "right"
            ? item.align
            : "left",
      },
    ];
  });
}

export function normalizeMarcafeHeroTemplate(
  row: Partial<MarcafeHeroTemplate> & Record<string, unknown>
): MarcafeHeroTemplate {
  const leftX = boundedNumber(row.left_x, defaultMarcafeHeroTemplate.left_x, 0, 96);
  const leftY = boundedNumber(row.left_y, defaultMarcafeHeroTemplate.left_y, 0, 96);
  const leftWidth = boundedNumber(
    row.left_width,
    defaultMarcafeHeroTemplate.left_width,
    4,
    100 - leftX
  );
  const leftHeight = boundedNumber(
    row.left_height,
    defaultMarcafeHeroTemplate.left_height,
    4,
    100 - leftY
  );
  const rightX = boundedNumber(row.right_x, defaultMarcafeHeroTemplate.right_x, 0, 96);
  const rightY = boundedNumber(row.right_y, defaultMarcafeHeroTemplate.right_y, 0, 96);
  const rightWidth = boundedNumber(
    row.right_width,
    defaultMarcafeHeroTemplate.right_width,
    4,
    100 - rightX
  );
  const rightHeight = boundedNumber(
    row.right_height,
    defaultMarcafeHeroTemplate.right_height,
    4,
    100 - rightY
  );
  const canvasElements = parseMarcafeHeroCanvasElements(row.canvas_elements);

  return {
    ...defaultMarcafeHeroTemplate,
    ...row,
    id: stringValue(row.id, ""),
    name: stringValue(row.name, defaultMarcafeHeroTemplate.name),
    eyebrow: stringValue(row.eyebrow, defaultMarcafeHeroTemplate.eyebrow),
    title: stringValue(row.title, defaultMarcafeHeroTemplate.title),
    description: stringValue(row.description, defaultMarcafeHeroTemplate.description),
    background_start: safeHeroColor(
      stringValue(row.background_start, defaultMarcafeHeroTemplate.background_start),
      defaultMarcafeHeroTemplate.background_start
    ),
    background_end: safeHeroColor(
      stringValue(row.background_end, defaultMarcafeHeroTemplate.background_end),
      defaultMarcafeHeroTemplate.background_end
    ),
    text_color: safeHeroColor(
      stringValue(row.text_color, defaultMarcafeHeroTemplate.text_color),
      defaultMarcafeHeroTemplate.text_color
    ),
    eyebrow_color: safeHeroColor(
      stringValue(row.eyebrow_color, defaultMarcafeHeroTemplate.eyebrow_color),
      defaultMarcafeHeroTemplate.eyebrow_color
    ),
    left_image_src: stringValue(
      row.left_image_src,
      defaultMarcafeHeroTemplate.left_image_src
    ),
    left_image_alt: stringValue(
      row.left_image_alt,
      defaultMarcafeHeroTemplate.left_image_alt
    ),
    left_x: leftX,
    left_y: leftY,
    left_width: leftWidth,
    left_height: leftHeight,
    right_image_src: stringValue(
      row.right_image_src,
      defaultMarcafeHeroTemplate.right_image_src
    ),
    right_image_alt: stringValue(
      row.right_image_alt,
      defaultMarcafeHeroTemplate.right_image_alt
    ),
    right_x: rightX,
    right_y: rightY,
    right_width: rightWidth,
    right_height: rightHeight,
    canvas_elements: canvasElements ?? defaultMarcafeHeroCanvasElements,
    is_active: row.is_active === true,
    created_at: stringValue(row.created_at, ""),
    updated_at: stringValue(row.updated_at, ""),
  };
}
