"use client";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import {
  cloudinaryImageLoader,
  isCloudinaryImage,
  validImageSource,
} from "@/lib/image-loader";
import { cn } from "@/lib/utils";

/** Project screenshot in a fixed-ratio frame; a broken or missing image shows a calm fallback. */
export function ProjectImage({
  src,
  alt,
  sizes,
  priority = false,
  fallbackLabel = "Image unavailable",
  ratio,
  quality,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  /** Text of the calm fallback (e.g. "No preview" for a document that never had one). */
  fallbackLabel?: string;
  /** Width / height of the image: the frame takes the image's own ratio (nothing is cropped). */
  ratio?: number;
  quality?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const usable = Boolean(src && validImageSource(src) && !failed);
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-(--media-radius) bg-(--media-bg)",
        !ratio && "aspect-[16/10]",
        className,
      )}
      style={ratio ? { aspectRatio: String(ratio) } : undefined}
    >
      {usable ? (
        <Image
          src={src!}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          quality={quality}
          loader={isCloudinaryImage(src!) ? cloudinaryImageLoader : undefined}
          unoptimized={!isCloudinaryImage(src!)}
          onError={() => setFailed(true)}
          className="object-cover object-top"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted">
          <ImageOff
            aria-hidden="true"
            className="size-(--icon-md)"
            strokeWidth={1.5}
          />
          <span className="font-meta text-meta">{fallbackLabel}</span>
        </div>
      )}
    </div>
  );
}
