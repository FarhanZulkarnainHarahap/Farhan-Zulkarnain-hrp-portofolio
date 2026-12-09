"use client";
/**
 * Magnetic wrapper for a primary action (Motion for React springs). On a fine pointer the control
 * leans toward the cursor (up to AMPLITUDE.magnetic px) and its label a little further
 * (--magnetic-x/-y, read by CSS), then springs back when the pointer leaves. Press gives a short
 * spring squash on every device. Keyboard focus never moves it. The rendered tree is identical on
 * all devices (no hydration mismatch); only the handlers are inert without a fine pointer.
 *
 * Two layers, two owners (docs/MOTION_SYSTEM.md → ownership): the outer span belongs to the layout
 * and to GSAP (a staggered Reveal or the hero entrance moves the direct children of its group),
 * the inner one to Motion's springs. Without the split both engines would write the same
 * transform, and whichever ran last would win (the reveal's starting offset was lost on a first
 * visit, when Motion's features load after GSAP has set it). `className` styles the outer span.
 */
import { m, useMotionValueEvent, useSpring } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { usePointerEffects } from "@/hooks/useMotionTier";
import { AMPLITUDE, SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils";

export function MagneticButton({
  children,
  className,
  strength = AMPLITUDE.magnetic,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const enabled = usePointerEffects();
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(0, SPRING.magnetic);
  const y = useSpring(0, SPRING.magnetic);
  useMotionValueEvent(x, "change", (v) => ref.current?.style.setProperty("--magnetic-x", `${(v / strength) * AMPLITUDE.magneticLabel}px`));
  useMotionValueEvent(y, "change", (v) => ref.current?.style.setProperty("--magnetic-y", `${(v / strength) * AMPLITUDE.magneticLabel}px`));

  return (
    <span className={cn("inline-flex", className)}>
      <m.span
        ref={ref}
        data-motion="magnetic"
        className="magnetic inline-flex"
        style={{ x, y }}
        whileTap={{ scale: 0.96 }}
        transition={SPRING.press}
        onPointerMove={(event) => {
          if (!enabled || event.pointerType !== "mouse" || !ref.current) return;
          const rect = ref.current.getBoundingClientRect();
          const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          x.set(Math.max(-1, Math.min(1, dx)) * strength);
          y.set(Math.max(-1, Math.min(1, dy)) * strength * 0.6);
        }}
        onPointerLeave={() => {
          x.set(0);
          y.set(0);
        }}
      >
        {children}
      </m.span>
    </span>
  );
}
