import { createClient } from "@/lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowedContentTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function isNewsImage(
  value: unknown,
): value is { content_type: string; image_base64: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "content_type" in value &&
    typeof value.content_type === "string" &&
    "image_base64" in value &&
    typeof value.image_base64 === "string"
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!uuidPattern.test(id)) {
    return Response.json({ error: "Image not found." }, { status: 404 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("get_news_image", { p_image_id: id })
    .maybeSingle();

  if (error) {
    return Response.json({ error: "Unable to load image." }, { status: 500 });
  }
  if (!isNewsImage(data) || !allowedContentTypes.has(data.content_type)) {
    return Response.json({ error: "Image not found." }, { status: 404 });
  }

  return new Response(Buffer.from(data.image_base64, "base64"), {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": data.content_type,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
