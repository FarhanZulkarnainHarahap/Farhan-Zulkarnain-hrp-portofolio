import { RevealImage } from "@/components/motion/RevealImage";
import { ProjectImage } from "@/components/projects/ProjectImage";
import type { ImageVariant } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

function host(url?: string | null) {
  if (!url) return null;
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/**
 * A project screenshot inside a quiet browser frame (the real live URL host, when stored).
 * Layers (docs/MOTION_SYSTEM.md → ownership): RevealImage (GSAP: mask + scroll depth) →
 * .card-media (CSS: hover zoom + pointer shift inside an InteractiveCard) → the image. The live
 * dot in the address bar breathes (idle, decorative).
 */
export function BrowserFrame({
  src,
  alt,
  url,
  sizes,
  className,
  imageClassName,
  reveal,
  parallax = 0,
}: {
  src: string | null | undefined;
  alt: string;
  url?: string | null;
  sizes: string;
  className?: string;
  imageClassName?: string;
  reveal?: ImageVariant;
  parallax?: number;
}) {
  const address = host(url);
  const media = (
    <div className="card-media h-full">
      <ProjectImage src={src} alt={alt} sizes={sizes} className={cn("rounded-none", imageClassName)} />
    </div>
  );
  return (
    <div
      className={cn(
        "browser-frame overflow-hidden rounded-(--card-radius) border border-hairline bg-surface shadow-(--shadow-media)",
        className,
      )}
    >
      <div className="flex items-center gap-1.5 border-b border-hairline px-3 py-2" aria-hidden="true">
        <span className="size-2 rounded-pill bg-elevated" />
        <span className="size-2 rounded-pill bg-elevated" />
        <span className="size-2 rounded-pill bg-elevated" />
        {address && (
          <span className="ml-3 inline-flex min-w-0 items-center gap-1.5 truncate rounded-pill bg-canvas px-3 py-0.5 font-meta text-meta text-muted">
            <span className="live-dot" />
            <span className="truncate">{address}</span>
          </span>
        )}
      </div>
      <div className="browser-frame__media overflow-hidden">
        {reveal ? (
          <RevealImage variant={reveal} parallax={parallax}>
            {media}
          </RevealImage>
        ) : (
          media
        )}
      </div>
    </div>
  );
}
