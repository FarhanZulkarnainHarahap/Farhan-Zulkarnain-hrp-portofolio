import type { CSSProperties } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/container";
import { isPortrait, planGallery, type SizedMedia } from "@/lib/case-study/media";
import { cn } from "@/lib/utils";
import { MediaFigure } from "./MediaFigure";

/**
 * Screens after the cover, laid out by lib/case-study/media.ts → planGallery: rows alternate
 * between ratio-justified groups (equal heights, nothing cropped), full-width shots and offset
 * shots. Phones stack on small screens except when a row is phones only.
 */
export function ProjectGallery({ media, startIndex }: { media: SizedMedia[]; startIndex: number }) {
  if (!media.length) return null;
  const rows = planGallery(media);
  let index = startIndex;
  return (
    <section aria-labelledby="case-screens" className="pt-section-sm">
      <Container size="wide" className="flex flex-col gap-10 md:gap-14">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-hairline pt-6">
          <h2 id="case-screens" className="font-meta text-label text-muted uppercase">
            Screens
          </h2>
          <p className="font-meta text-meta text-muted">
            <span className="tabular-nums">{startIndex + media.length}</span> images · select one to enlarge
          </p>
        </div>
        {rows.map((row, r) => {
          if (row.layout === "row") {
            const phonesOnly = row.items.every(isPortrait);
            const columns = row.items.map((item) => `${item.ratio.toFixed(4)}fr`).join(" ");
            return (
              <Reveal
                key={r}
                variant="rise"
                stagger
                className={cn(
                  "grid gap-6 md:gap-5 md:[grid-template-columns:var(--cols)]",
                  phonesOnly && "[grid-template-columns:var(--cols)] gap-3 md:mx-auto md:w-[min(100%,52rem)]",
                )}
                style={{ "--cols": columns } as CSSProperties}
              >
                {row.items.map((item) => (
                  <MediaFigure
                    key={item.src}
                    media={item}
                    index={index++}
                    sizes={`(min-width: 768px) ${Math.round((item.ratio / row.items.reduce((sum, i) => sum + i.ratio, 0)) * 100)}vw, ${phonesOnly ? Math.round(100 / row.items.length) : 100}vw`}
                    className={cn(!phonesOnly && isPortrait(item) && "max-md:mx-auto max-md:w-[min(100%,17rem)]")}
                  />
                ))}
              </Reveal>
            );
          }
          const [item] = row.items;
          const portrait = isPortrait(item);
          return (
            <Reveal
              key={r}
              variant="rise"
              className={cn(
                row.layout === "offset" && "md:w-[78%]",
                row.layout === "offset" && row.side === "end" && "md:ml-auto",
                portrait && "mx-auto w-[min(100%,20rem)]",
              )}
            >
              <MediaFigure
                media={item}
                index={index++}
                sizes={row.layout === "wide" ? "(min-width: 1344px) 1344px, 100vw" : "(min-width: 768px) 78vw, 100vw"}
              />
            </Reveal>
          );
        })}
      </Container>
    </section>
  );
}
