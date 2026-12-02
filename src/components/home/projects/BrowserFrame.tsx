import { ProjectImage } from "@/components/projects/ProjectImage";
import { cn } from "@/lib/utils";

function host(url?: string | null) {
  if (!url) return null;
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** A project screenshot inside a quiet browser frame (the real live URL host, when stored). */
export function BrowserFrame({
  src,
  alt,
  url,
  sizes,
  className,
  imageClassName,
}: {
  src: string | null | undefined;
  alt: string;
  url?: string | null;
  sizes: string;
  className?: string;
  imageClassName?: string;
}) {
  const address = host(url);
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
          <span className="ml-3 min-w-0 truncate rounded-pill bg-canvas px-3 py-0.5 font-meta text-meta text-muted">
            {address}
          </span>
        )}
      </div>
      <div className="browser-frame__media overflow-hidden">
        <ProjectImage src={src} alt={alt} sizes={sizes} className={cn("rounded-none", imageClassName)} />
      </div>
    </div>
  );
}
