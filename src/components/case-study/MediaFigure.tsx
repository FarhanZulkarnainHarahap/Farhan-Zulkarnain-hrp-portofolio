import { Maximize2 } from "lucide-react";
import { RevealImage } from "@/components/motion/RevealImage";
import { ProjectImage } from "@/components/projects/ProjectImage";
import type { SizedMedia } from "@/lib/case-study/media";
import { cn } from "@/lib/utils";

/**
 * One screenshot: a hairline frame at the image's own ratio (16:10 when unknown) and a mono
 * figure caption. The frame is a button that opens the lightbox (MediaLightbox listens for
 * [data-lightbox] clicks); without JavaScript it is simply an image.
 */
export function MediaFigure({
  media,
  index,
  sizes,
  parallax,
  className,
  frameClassName,
}: {
  media: SizedMedia;
  /** Position in the page's media list (0 = cover); also the lightbox slide. */
  index: number;
  sizes: string;
  /** Frame reveal with scroll depth (in % of the image height) on the image layer only. */
  parallax?: number;
  className?: string;
  frameClassName?: string;
}) {
  const image = (
    <ProjectImage
      src={media.src}
      alt={media.alt}
      sizes={sizes}
      quality={80}
      ratio={media.measured ? media.ratio : undefined}
      className="case-figure__image rounded-none"
    />
  );
  return (
    <figure className={cn("case-figure flex min-w-0 flex-col gap-3", className)}>
      <button
        type="button"
        data-lightbox={index}
        aria-haspopup="dialog"
        className={cn(
          "case-figure__frame group relative block w-full cursor-zoom-in overflow-hidden rounded-(--media-radius) bg-(--media-bg) text-left",
          frameClassName,
        )}
      >
        <span className="sr-only">Enlarge image: </span>
        {parallax ? (
          <RevealImage variant="frame" parallax={parallax}>
            {image}
          </RevealImage>
        ) : (
          image
        )}
        <span
          aria-hidden="true"
          className="case-figure__zoom pointer-events-none absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full border border-hairline-strong bg-canvas/80 text-ink backdrop-blur-sm [&_svg]:size-(--icon-sm)"
        >
          <Maximize2 strokeWidth={1.75} />
        </span>
      </button>
      {media.caption && (
        <figcaption className="flex items-baseline gap-3 font-meta text-meta text-muted [overflow-wrap:anywhere]">
          <span className="shrink-0 text-accent tabular-nums">Fig. {String(index + 1).padStart(2, "0")}</span>
          <span>{media.caption}</span>
        </figcaption>
      )}
    </figure>
  );
}
