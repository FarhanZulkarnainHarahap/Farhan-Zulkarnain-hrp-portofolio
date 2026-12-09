"use client";
/**
 * Page entrance wrapper (lib/motion/timelines.ts → pageEntrance). Wrap a page's opening block;
 * mark its parts with data-intro="eyebrow|lead|cta|status|visual" and data-intro-line. Runs once
 * per mount (also after client-side navigation), before the first paint of the new page.
 */
import { useRef, type ComponentPropsWithoutRef, type ElementType } from "react";
import { useGSAP } from "@/lib/gsap";
import { currentTier } from "@/lib/motion/config";
import { pageEntrance } from "@/lib/motion/timelines";
import { introPlaying, onIntroOpen } from "@/lib/motion/intro";

type Props = ComponentPropsWithoutRef<"div"> & { as?: ElementType };

export function Entrance({ as = "div", children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Polymorphic tag; typed as div for the ref (any block element works the same here).
  const Tag = as as "div";
  useGSAP(
    () => {
      const tier = currentTier();
      if (!ref.current || tier === "reduced") return;
      const tl = pageEntrance(ref.current, tier);
      // Held while the site intro covers the page; plays when its panels open (lib/motion/intro.ts).
      if (!introPlaying()) return;
      tl.pause();
      return onIntroOpen(() => tl.play());
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} data-entrance={"page"} {...rest}>
      {children}
    </Tag>
  );
}
