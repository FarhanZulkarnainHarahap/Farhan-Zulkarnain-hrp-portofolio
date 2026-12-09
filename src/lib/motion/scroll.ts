"use client";
/**
 * Smooth scrolling (Lenis) on GSAP's clock (docs/MOTION_SYSTEM.md → Scroll).
 *
 * - One instance for the public site, created by SmoothScrollProvider, destroyed on unmount.
 * - Driven by gsap.ticker (no second rAF loop); every Lenis scroll event updates ScrollTrigger.
 * - Wheel only: touch keeps the platform's native momentum (syncTouch: false), keyboard and
 *   scrollbar scrolling stay native (Lenis follows them). Not created at all on touch-only
 *   devices (SMOOTH_SCROLL.query): there is no wheel to smooth there.
 * - Never created under reduced motion; then every helper falls back to native scrolling.
 * - Modals (mobile menu, ⌘K palette) pause it so the page behind cannot scroll.
 */
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { SMOOTH_SCROLL, motionAllowed } from "./config";

let lenis: Lenis | null = null;
let tick: ((time: number) => void) | null = null;
let pauses = 0;

/** Input that hands the scroll back to the visitor during a glide. */
const TAKEOVER = ["keydown", "pointerdown", "touchstart", "wheel"] as const;
const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta"]);
/** Settles the glide in flight (false: replaced or interrupted before it arrived). */
let settle: ((arrived: boolean) => void) | null = null;

export function createSmoothScroll(): Lenis | null {
  if (lenis || typeof window === "undefined" || !motionAllowed()) return lenis;
  if (!window.matchMedia(SMOOTH_SCROLL.query).matches) return null;
  lenis = new Lenis({
    lerp: SMOOTH_SCROLL.lerp,
    wheelMultiplier: SMOOTH_SCROLL.wheelMultiplier,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false,
    anchors: false, // same-page anchors are handled by SmoothScrollProvider (history + focus)
    stopInertiaOnNavigate: true,
    // Let dialogs and anything marked data-lenis-prevent scroll natively.
    prevent: (node) => node.closest("dialog, [data-lenis-prevent]") !== null,
  });
  lenis.on("scroll", ScrollTrigger.update);
  tick = (time: number) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  // Lenis and ScrollTrigger must see the same time; lag smoothing would desync them.
  gsap.ticker.lagSmoothing(0);
  if (pauses > 0) lenis.stop();
  return lenis;
}

export function destroySmoothScroll() {
  settle?.(false);
  if (tick) gsap.ticker.remove(tick);
  tick = null;
  lenis?.destroy();
  lenis = null;
  gsap.ticker.lagSmoothing(500, 33);
}

export const getLenis = () => lenis;

/** Header height, so anchored sections land below the sticky bar. */
export function navOffset() {
  const header = document.querySelector<HTMLElement>("[data-site-header]");
  return header ? header.getBoundingClientRect().height : 0;
}

/**
 * Scroll to an element or y position. Smooth (Lenis) when motion is allowed, instant otherwise.
 * Resolves true once the scroll has arrived, false if it was cut short.
 *
 * The position is always resolved here, as a number: given an element, Lenis would also subtract
 * the target's scroll-margin-top and the root's scroll-padding-top on top of `offset`, so an
 * anchor would land two header heights too low. Callers pass the exact offset they want.
 *
 * The visitor always wins: a key, click, touch or wheel during the glide stops it where it is.
 * Lenis ignores native scrolling while its own animation runs, so without this, keyboard and
 * scrollbar scrolling would be overridden until the glide lands.
 */
export function scrollToTarget(target: Element | number, { offset = 0, immediate = false } = {}) {
  settle?.(false);
  return new Promise<boolean>((resolve) => {
    const from = window.scrollY;
    const to = Math.max(0, typeof target === "number" ? target : target.getBoundingClientRect().top + from + offset);
    const smooth = lenis;
    if (smooth && !immediate) {
      const distance = Math.abs(to - from);
      const duration = Math.min(
        SMOOTH_SCROLL.anchorMax,
        Math.max(SMOOTH_SCROLL.anchorMin, SMOOTH_SCROLL.anchorMin + distance / 6000),
      );
      const takeover = (event: Event) => {
        if (event instanceof KeyboardEvent && MODIFIERS.has(event.key)) return;
        finish(false);
        smooth.reset(); // stop where it is; the visitor's own scrolling carries on from here
      };
      const finish = (arrived: boolean) => {
        if (settle !== finish) return;
        settle = null;
        TAKEOVER.forEach((type) => window.removeEventListener(type, takeover, true));
        resolve(arrived);
      };
      settle = finish;
      TAKEOVER.forEach((type) => window.addEventListener(type, takeover, { capture: true, passive: true }));
      smooth.scrollTo(to, {
        duration,
        easing: (t) => 1 - Math.pow(1 - t, 3.2),
        force: true,
        onComplete: () => finish(true),
      });
      return;
    }
    window.scrollTo({ top: to, behavior: "instant" });
    resolve(true);
  });
}

/** Pause smooth scrolling while a modal is open (nested calls are counted). */
export function pauseSmoothScroll() {
  pauses++;
  lenis?.stop();
}
export function resumeSmoothScroll() {
  pauses = Math.max(0, pauses - 1);
  if (pauses === 0) lenis?.start();
}
