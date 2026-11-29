import Image from "@/components/media-image";

export function AdminThumb({ src, alt }: { src?: string | null; alt: string }) {
  if (!src) {
    return (
      <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-lg border border-[#eadfce] bg-[#faf6ef] text-[10px] text-zinc-400">
        No image
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={56}
      height={56}
      className="size-14 shrink-0 rounded-lg border border-[#eadfce] bg-white object-contain p-1"
    />
  );
}
