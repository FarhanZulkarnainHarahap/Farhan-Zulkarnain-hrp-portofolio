/**
 * Easing curves shared by GSAP (CustomEase names), Motion for React (cubic-bezier arrays) and CSS
 * (the --ease-* custom properties in globals.css carry the same numbers).
 */
import type { CustomEase as CustomEaseType } from "gsap/CustomEase";

export const BEZIER = {
  standard: [0.2, 0, 0, 1],
  enter: [0.16, 1, 0.3, 1],
  exit: [0.4, 0, 1, 1],
  /** Slow-in, long settle: editorial lines and image masks. */
  editorial: [0.65, 0.05, 0.2, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

const path = ([x1, y1, x2, y2]: readonly number[]) => `M0,0 C${x1},${y1} ${x2},${y2} 1,1`;

/** Registers "motion.standard", "motion.enter", "motion.exit", "motion.editorial". */
export function registerEases(CustomEase: typeof CustomEaseType) {
  CustomEase.create("motion.standard", path(BEZIER.standard));
  CustomEase.create("motion.enter", path(BEZIER.enter));
  CustomEase.create("motion.exit", path(BEZIER.exit));
  CustomEase.create("motion.editorial", path(BEZIER.editorial));
}
