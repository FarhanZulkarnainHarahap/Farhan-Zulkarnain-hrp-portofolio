"use client";
/**
 * Single GSAP registry (docs/MOTION_SYSTEM.md). Every GSAP import on the site goes through here so
 * plugins are registered once and every tween shares the same eases and defaults.
 *
 *  - Plugins: ScrollTrigger (scroll-linked choreography), SplitText (editorial type), CustomEase
 *    (the shared curves in lib/motion/easing.ts), useGSAP (scoped contexts, cleanup on unmount).
 *  - One clock: Lenis is driven from gsap.ticker (lib/motion/scroll.ts), so smooth scrolling,
 *    ScrollTrigger and every tween advance in the same animation frame.
 *  - Reduced motion: callers check motionAllowed() / currentTier(); nothing is pre-hidden unless
 *    <html class="js-motion"> was set before paint (app/layout.tsx).
 */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DURATION, EASE, STAGGER, TIER_QUERY } from "@/lib/motion/config";
import { registerEases } from "@/lib/motion/easing";

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

let registered = false;

/** Registers plugins, eases and defaults. Safe to call repeatedly (and on the server: no-op). */
export function setupGsap() {
  if (registered || typeof window === "undefined") return gsap;
  registered = true;
  gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, SplitText);
  registerEases(CustomEase);
  gsap.defaults({ ease: EASE.enter, duration: DURATION.reveal });
  // Mobile address-bar show/hide must not re-measure every trigger mid-scroll.
  ScrollTrigger.config({ ignoreMobileResize: true });
  return gsap;
}

export type MotionTokens = { fast: number; base: number; slow: number; reveal: number; stagger: number };

/** Timing tokens in seconds (kept for the /projects Flip; new code reads lib/motion/config). */
export function tokens(): MotionTokens {
  return { fast: DURATION.micro, base: 0.24, slow: 0.42, reveal: DURATION.reveal, stagger: STAGGER.base };
}

export function prefersMotion() {
  return typeof window !== "undefined" && !window.matchMedia(TIER_QUERY.reduced).matches;
}

export function markMotionReady() {
  document.documentElement.classList.add("motion-ready");
}

setupGsap();

export { gsap, useGSAP, ScrollTrigger, SplitText, CustomEase };
