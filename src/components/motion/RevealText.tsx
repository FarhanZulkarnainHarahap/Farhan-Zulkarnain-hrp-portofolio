"use client";
/**
 * Editorial text reveal with GSAP SplitText (lib/motion/presets.ts → textReveal).
 *  - lines: masked lines rise (headings); words: words rise with a slight turn; chars: soft
 *    letter cascade; cross: masked lines glide in from alternate sides (closing statements);
 *    scrub: words brighten with the scroll (long paragraphs).
 *  - Accessibility: SplitText's aria "auto" keeps the original text as the element's accessible
 *    name and hides the fragments; nothing is split without JS or under reduced motion.
 *  - Lines re-split on resize and font load (autoSplit) without restarting a finished reveal.
 */
import { useRef, type ComponentPropsWithoutRef, type ElementType } from "react";
import { SplitText, useGSAP } from "@/lib/gsap";
import { motionAllowed } from "@/lib/motion/config";
import { afterPlacement, alreadyVisible, textReveal, type TextVariant } from "@/lib/motion/presets";

type Props = ComponentPropsWithoutRef<"p"> & {
  as?: ElementType;
  variant?: TextVariant;
  delay?: number;
};

export function RevealText({ as = "p", variant = "lines", delay = 0, children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Polymorphic tag; typed as div for the ref (any block element works the same here).
  const Tag = as as "div";
  useGSAP(
    (_, contextSafe) => {
      const el = ref.current;
      if (!el || !motionAllowed()) return;
      // Decided once the page has been scrolled into place (see afterPlacement).
      return afterPlacement(contextSafe, () => {
        if (variant !== "scrub" && alreadyVisible(el)) return;
        SplitText.create(el, {
          type: variant === "lines" || variant === "cross" ? "lines" : variant === "chars" ? "words,chars" : "words",
          mask: variant === "lines" || variant === "cross" ? "lines" : undefined,
          linesClass: "split-line",
          autoSplit: variant === "lines" || variant === "cross",
          aria: "auto",
          onSplit: (self) => textReveal(el, self, variant, delay),
        });
      });
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} data-motion={`text-${variant}`} {...rest}>
      {children}
    </Tag>
  );
}
