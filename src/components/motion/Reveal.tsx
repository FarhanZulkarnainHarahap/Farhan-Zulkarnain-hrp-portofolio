"use client";
/**
 * Block reveal (lib/motion/presets.ts → blockReveal). Server-rendered children stay visible
 * without JS and under reduced motion; content already on screen at start is never hidden.
 *
 *   <Reveal variant="tilt" stagger> …items… </Reveal>   // stagger = animate direct children
 */
import { useRef, type ElementType, type ComponentPropsWithoutRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { motionAllowed } from "@/lib/motion/config";
import { afterPlacement, alreadyVisible, blockReveal, type BlockVariant } from "@/lib/motion/presets";

type Props = ComponentPropsWithoutRef<"div"> & {
  as?: ElementType;
  variant?: BlockVariant;
  /** Animate the direct children one after another instead of the block itself. */
  stagger?: boolean;
  delay?: number;
};

export function Reveal({ as = "div", variant = "rise", stagger = false, delay = 0, children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Polymorphic tag; typed as div for the ref (any block element works the same here).
  const Tag = as as "div";
  useGSAP(
    (_, contextSafe) => {
      const el = ref.current;
      if (!el || !motionAllowed()) return;
      // [data-revealed] lets CSS follow along (e.g. the About code card types itself after this).
      const revealed = () => el.setAttribute("data-revealed", "");
      // Decided once the page has been scrolled into place (see afterPlacement).
      return afterPlacement(contextSafe, () => {
        if (alreadyVisible(el)) return revealed();
        blockReveal(el, stagger ? Array.from(el.children) : el, variant, delay, revealed);
      }, el);
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} data-motion={"reveal"} {...rest}>
      {children}
    </Tag>
  );
}
