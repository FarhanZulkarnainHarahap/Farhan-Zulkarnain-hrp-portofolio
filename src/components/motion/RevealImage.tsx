"use client";
/**
 * Image masking (lib/motion/presets.ts → imageReveal). The frame clips open while the inner layer
 * settles from a slight zoom; `parallax` (in % of the image height) adds a scroll drift to the
 * inner layer only, so the frame and the layout never move. Nested inside, a hover layer may be
 * driven by Motion for React (InteractiveCard): GSAP owns this layer, Motion owns the next one.
 */
import { useRef, type ReactNode } from "react";
import { useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { currentTier, motionAllowed } from "@/lib/motion/config";
import { afterPlacement, alreadyVisible, imageParallax, imageReveal, type ImageVariant } from "@/lib/motion/presets";

export function RevealImage({
  children,
  variant = "curtain",
  parallax = 0,
  className,
}: {
  children: ReactNode;
  variant?: ImageVariant;
  parallax?: number;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useGSAP(
    (_, contextSafe) => {
      const box = root.current;
      const layer = inner.current;
      if (!box || !layer || !motionAllowed()) return;
      // Phones: no scroll depth (a scrubbed tween restyled on every scroll frame); the mask stays.
      const depth = currentTier() === "mobile" ? 0 : parallax;
      // Decided once the page has been scrolled into place (see afterPlacement).
      return afterPlacement(contextSafe, () => {
        if (alreadyVisible(box)) {
          // On screen at start: no mask, but the scroll depth still applies.
          if (depth) imageParallax(box, layer, depth);
          return;
        }
        imageReveal(box, layer, variant, depth);
      }, box);
    },
    { scope: root },
  );
  return (
    <div ref={root} data-motion="image" className={cn("relative overflow-hidden", className)}>
      <div ref={inner} className="reveal-image__inner h-full w-full will-change-auto">
        {children}
      </div>
    </div>
  );
}
