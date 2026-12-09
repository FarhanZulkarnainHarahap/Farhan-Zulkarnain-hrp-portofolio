/**
 * Motion configuration: the single source for timing, easing, springs, scroll behaviour, device
 * tiers and per-section intensity (docs/MOTION_SYSTEM.md). GSAP reads seconds; Motion for React
 * reads spring objects; CSS reads the matching custom properties in globals.css.
 */

/** Durations in seconds (brief: micro 120–200 ms … ambient 6–20 s). */
export const DURATION = {
  micro: 0.16,
  hover: 0.32,
  reveal: 0.7,
  editorial: 0.95,
  section: 1.1,
  entrance: 1.6,
} as const;

/** Named GSAP eases (registered by lib/motion/easing.ts). */
export const EASE = {
  standard: "motion.standard",
  enter: "motion.enter",
  exit: "motion.exit",
  editorial: "motion.editorial",
  drift: "sine.inOut",
  scrub: "none",
} as const;

/** Stagger between siblings, seconds. */
export const STAGGER = { tight: 0.04, base: 0.07, loose: 0.12 } as const;

/** Motion for React springs (organic, interruptible). */
export const SPRING = {
  /** Press / release feedback. */
  press: { type: "spring", stiffness: 520, damping: 32, mass: 0.6 },
  /** Hover lifts and colour-independent transforms. */
  hover: { type: "spring", stiffness: 300, damping: 24, mass: 0.7 },
  /** Magnetic buttons follow the pointer and settle back. */
  magnetic: { type: "spring", stiffness: 220, damping: 15, mass: 0.5 },
  /** Card tilt and pointer-driven displacement. */
  tilt: { type: "spring", stiffness: 170, damping: 20, mass: 0.8 },
  /** Shared-layout indicators (nav underline, filter pill). */
  layout: { type: "spring", stiffness: 380, damping: 34, mass: 0.8 },
} as const;

/** Lenis: smooth but responsive (low inertia, no touch hijack). */
export const SMOOTH_SCROLL = {
  lerp: 0.12,
  wheelMultiplier: 1,
  /** Anchor scrolls: duration grows with distance, clamped. */
  anchorMin: 0.6,
  anchorMax: 1.4,
  /**
   * Only where a wheel or trackpad can exist (a mouse-like pointer). On touch-only devices Lenis
   * would smooth nothing (touch stays native) yet still read the scroll position on every native
   * scroll event, a forced layout per frame on a phone (docs/PERFORMANCE_REPORT.md).
   */
  query: "(any-pointer: fine)",
} as const;

/** ScrollTrigger defaults for one-shot reveals. */
export const TRIGGER = {
  start: "top 84%",
  editorialStart: "top 78%",
} as const;

export type MotionTier = "desktop" | "tablet" | "mobile" | "reduced";

/**
 * The site's own motion preference. The site does NOT follow the operating system's
 * prefers-reduced-motion (owner's decision, 2026-12-09: Windows turns it on with "Animation
 * effects: off", which hid the whole scroll story from visitors who never asked for that).
 * Visitors who need less motion choose "Reduce motion" in the command palette (⌘K); the choice is
 * kept in localStorage under this key and read before first paint (app/layout.tsx).
 */
export const MOTION_PREF_KEY = "site-motion";
export const MOTION_PREF_REDUCE = "reduce";

/** True when the visitor chose "Reduce motion" on this site. */
export function siteReducedMotion() {
  try {
    return window.localStorage.getItem(MOTION_PREF_KEY) === MOTION_PREF_REDUCE;
  } catch {
    return false; // storage blocked: full motion
  }
}

/** Store the choice; the page reloads so every layer (hero track, reveals, loops) starts clean. */
export function setSiteReducedMotion(reduce: boolean) {
  try {
    if (reduce) window.localStorage.setItem(MOTION_PREF_KEY, MOTION_PREF_REDUCE);
    else window.localStorage.removeItem(MOTION_PREF_KEY);
  } catch {
    return;
  }
  window.location.reload();
}

/** Media queries that define the device tiers (evaluated in order, after the site preference). */
export const TIER_QUERY = {
  desktop: "(min-width: 1024px) and (hover: hover) and (pointer: fine)",
  tablet: "(min-width: 640px)",
} as const;

/** Amplitude multiplier per tier (parallax, ambient drift, pointer effects). */
export const TIER_SCALE: Record<MotionTier, number> = {
  desktop: 1,
  tablet: 0.6,
  mobile: 0.35,
  reduced: 0,
};

/** Pointer / hover amplitudes in px or deg at tier scale 1 (brief §04, §07). */
export const AMPLITUDE = {
  heroBackground: 4,
  heroMiddle: 7,
  heroForeground: 11,
  cardLift: 6,
  cardTilt: 2.5,
  cardMedia: 8,
  cardMediaScale: 1.05,
  magnetic: 8,
  magneticLabel: 3,
  imageParallax: 8, // yPercent range of an inner image layer
} as const;

/** Relative creative intensity per section (brief "Global animation intensity map"). */
export const INTENSITY = {
  hero: 0.9,
  navbar: 0.35,
  about: 0.45,
  projects: 0.85,
  projectDetails: 0.65,
  journey: 0.5,
  contact: 0.6,
  footer: 0.25,
} as const;

export function currentTier(): MotionTier {
  if (typeof window === "undefined") return "reduced";
  if (siteReducedMotion()) return "reduced";
  if (window.matchMedia(TIER_QUERY.desktop).matches) return "desktop";
  if (window.matchMedia(TIER_QUERY.tablet).matches) return "tablet";
  return "mobile";
}

export const motionAllowed = () => currentTier() !== "reduced";
