import Image from "@/components/media-image";
import Link from "next/link";

import { cn } from "@/lib/utils";

export function SiteLogo({
  className,
  imageSrc = "/images/prokrate-international-logo.png",
  imageAlt = "Prokrate International Trading Corporation",
  imageWidth = 2657,
  imageHeight = 768,
  tagline,
}: {
  className?: string;
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  tagline?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("flex min-w-0 items-center", tagline && "flex-col", className)}
    >
      <span className="flex min-w-0 items-center justify-center">
        <Image
          src={imageSrc}
          alt={imageAlt}
          width={imageWidth}
          height={imageHeight}
          unoptimized
          priority
          className="h-11 w-auto object-contain sm:h-12"
        />
      </span>
      {tagline ? (
        <span className="mt-1 whitespace-nowrap text-[7px] font-semibold tracking-[0.13em] text-[#3a2a22] sm:text-[9px] sm:tracking-[0.16em]">
          {tagline}
        </span>
      ) : null}
    </Link>
  );
}
