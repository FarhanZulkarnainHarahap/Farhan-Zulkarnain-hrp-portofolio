"use client";
/**
 * Pointer-driven parallax layers (GSAP quickTo: smooth interpolation, never a snap). Each layer
 * moves up to `amount` px toward/away from the pointer; leaving the area eases everything back to
 * rest. Desktop tier only (fine pointer + hover). Layers are moved with x/y only, so other GSAP
 * properties (scale) on the same element compose instead of fighting.
 * Pass `layers` as a module-level constant (it is an effect dependency).
 */
import { useEffect, type RefObject } from "react";
import { gsap } from "@/lib/gsap";
import { currentTier } from "@/lib/motion/config";

export type ParallaxLayerSpec = { selector: string; amount: number };

export function useMouseParallax(ref: RefObject<HTMLElement | null>, layers: ParallaxLayerSpec[], { duration = 1.1 } = {}) {
  useEffect(() => {
    const area = ref.current;
    if (!area || currentTier() !== "desktop") return;
    const movers = layers.flatMap(({ selector, amount }) =>
      Array.from(area.querySelectorAll<HTMLElement>(selector)).map((el) => ({
        amount,
        x: gsap.quickTo(el, "x", { duration, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration, ease: "power3.out" }),
      })),
    );
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = area.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      for (const m of movers) {
        m.x(-nx * m.amount);
        m.y(-ny * m.amount * 0.7);
      }
    };
    const reset = () => movers.forEach((m) => (m.x(0), m.y(0)));
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", reset);
      gsap.killTweensOf(
        layers.flatMap(({ selector }) => Array.from(area.querySelectorAll(selector))),
        "x,y",
      );
    };
  }, [ref, layers, duration]);
}
