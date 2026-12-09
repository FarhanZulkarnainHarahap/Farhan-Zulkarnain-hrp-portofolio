"use client";
/**
 * Motion environment for the public site (docs/MOTION_SYSTEM.md):
 *  - Motion for React through LazyMotion + `m` components (strict: the full `motion` bundle cannot
 *    be imported by accident); MotionConfig follows the site's "Reduce motion" choice (the OS
 *    setting is deliberately not used; lib/motion/config.ts → MOTION_PREF_KEY).
 *  - <html data-motion-tier> for CSS (ambient amplitude per tier), <html data-tab-hidden> while
 *    the tab is hidden (every CSS loop pauses; GSAP's ticker already sleeps in hidden tabs).
 *  - html.motion-ready once the first frame is painted (entrances replace the CSS pre-hide).
 *  - window.__motion: read-only diagnostics for the browser tests.
 */
import { LazyMotion, MotionConfig } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useMotionTier";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { currentTier, SPRING, TIER_QUERY } from "@/lib/motion/config";
import { getLenis } from "@/lib/motion/scroll";
import { pendingSetups } from "@/lib/motion/presets";

const loadFeatures = () => import("./motion-features").then((m) => m.default);

declare global {
  interface Window {
    __motion?: {
      tier: () => string;
      lenis: () => boolean;
      triggers: () => number;
      /** What each ScrollTrigger watches ("region tag#id.class"), to tell which one leaked or is missing. */
      triggerList: () => string[];
      activeTweens: () => number;
      /** Off-screen reveals not set up yet (they are set up in idle time after hydration). */
      pending: () => number;
    };
  }
}

/** "main", "footer", "header" (the page's own content vs the persistent layout) or "page". */
const region = (el: Element) => ["main", "footer", "header"].find((r) => el.closest(r)) ?? "page";
const describe = (el: Element) =>
  `${region(el)} ${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}` +
  Array.from(el.classList, (c) => `.${c}`).slice(0, 2).join("");

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const html = document.documentElement;
    // Usually already set before paint (app/layout.tsx): only a real change is written.
    const applyTier = () => {
      const tier = currentTier();
      if (html.getAttribute("data-motion-tier") !== tier) html.setAttribute("data-motion-tier", tier);
    };
    applyTier();
    const lists = Object.values(TIER_QUERY).map((q) => window.matchMedia(q));
    lists.forEach((l) => l.addEventListener("change", applyTier));

    const onVisibility = () => html.toggleAttribute("data-tab-hidden", document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    const ready = requestAnimationFrame(() => html.classList.add("motion-ready"));

    window.__motion = {
      tier: currentTier,
      lenis: () => getLenis() !== null,
      triggers: () => ScrollTrigger.getAll().length,
      triggerList: () => ScrollTrigger.getAll().map(({ trigger: el }) => (el ? describe(el) : "page (viewport)")),
      activeTweens: () => gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length,
      pending: pendingSetups,
    };
    return () => {
      cancelAnimationFrame(ready);
      lists.forEach((l) => l.removeEventListener("change", applyTier));
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion={reduced ? "always" : "never"} transition={SPRING.hover}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
