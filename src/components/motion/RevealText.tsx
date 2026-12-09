"use client";
/**
 * Editorial text reveal with GSAP SplitText (lib/motion/presets.ts → textReveal).
 * Every variant is a combination (React Bits patterns rebuilt on GSAP, presets.ts → textReveal):
 *  - lines: masked lines rise out of a soft blur (headings);
 *  - words: words rise with a slight turn while coming into focus (BlurText);
 *  - chars: letters flip up toward the reader, rising and sharpening;
 *  - float: letters spring up stretched and settle (ScrollFloat);
 *  - cross: masked lines glide in from alternate sides, in focus (closing statements);
 *  - scrub: words brighten with the scroll while the paragraph straightens (ScrollReveal);
 *  - decrypt: a label decrypts from left to right (DecryptedText; text-effects.ts → scramble).
 *  - Mobile tier: nothing is split; the block rises once (presets.ts → splitReveal).
 *  - Accessibility: SplitText's aria "auto" keeps the original text as the element's accessible
 *    name and hides the fragments; nothing is split without JS or under reduced motion.
 *  - Split and played when reached (presets.ts → splitReveal); lines re-split on resize and font
 *    load (autoSplit) without restarting a finished reveal.
 */
import { useRef, type ComponentPropsWithoutRef, type ElementType } from "react";
import { useGSAP } from "@/lib/gsap";
import { motionAllowed } from "@/lib/motion/config";
import { afterPlacement, alreadyVisible, splitReveal, textVariantFor, type TextVariant } from "@/lib/motion/presets";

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
        if (textVariantFor(variant) !== "scrub" && alreadyVisible(el)) return;
        splitReveal(el, variant, delay);
      }, el);
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} data-motion={`text-${variant}`} {...rest}>
      {children}
    </Tag>
  );
}
