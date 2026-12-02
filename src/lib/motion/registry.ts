/**
 * Animation contract (master prompt §12, DESIGN.md §7). Every animation on the public site is
 * declared here with its trigger, target, timing, single owner, interruption rule, cleanup and
 * reduced-motion fallback. The dev harness (/dev/motion, development only) lists this table and
 * tests/motion.spec.ts checks the runtime against it.
 */
export type MotionSpec = {
  id: string;
  section: "hero" | "about" | "projects" | "journey" | "contact" | "footer" | "nav" | "global";
  trigger: string;
  target: string;
  timing: string;
  owner: string;
  interruption: string;
  cleanup: string;
  reduced: string;
};

export const MOTION_REGISTRY: MotionSpec[] = [
  {
    id: "hero-scrub",
    section: "hero",
    trigger: "native scroll through the hero track (scheduler frame)",
    target: "canvas frame index (draw only); never a CSS transform",
    timing: "frame = progress × (frames − 1); exponential settle (rate 14/s), snap within 0.05 frame",
    owner: "HeroPlayer (sole writer of the canvas)",
    interruption: "new scroll retargets the settle; direction reverses naturally",
    cleanup: "unsubscribe scheduler, abort fetches, close ImageBitmaps, remove html.hero-scrub",
    reduced: "player never loads; poster + text, unpinned",
  },
  {
    id: "hero-intro",
    section: "hero",
    trigger: "first paint after hydration (html.motion-ready)",
    target: "[data-intro] eyebrow, lead, cta, status (opacity, translateY)",
    timing: "slow (420 ms) ease-enter, staggered 0 / 120 / 240 / 360 ms; H1 never animated",
    owner: "CSS transition (MotionController adds .motion-ready)",
    interruption: "none (one-shot); failsafe shows all after 2.5 s",
    cleanup: "none needed (class only)",
    reduced: "never hidden",
  },
  {
    id: "hero-decor",
    section: "hero",
    trigger: "idle loops while the hotspot is visible; hover/focus/press",
    target: "HTML overlay layers (steam, glow, cursor, paper, leaves, notebook) inside each hotspot",
    timing: "ambient 3–6 s drift loops; hover 150–240 ms",
    owner: "CSS on the hotspot's inner layer; HeroHotspots writes only position/visibility on the outer wrapper",
    interruption: "hover/press override the idle layer; leaving returns to idle",
    cleanup: "hotspots unmount with the player; loops pause via [data-visible] and hidden tab",
    reduced: "static layers, no loops; buttons still work",
  },
  {
    id: "mask-reveal",
    section: "global",
    trigger: "IntersectionObserver, element enters 85% of the viewport (once)",
    target: "[data-mask-reveal] .mask-line > span (translateY)",
    timing: "reveal 720 ms ease-enter, line stagger 70 ms",
    owner: "CSS transition (MotionController sets [data-revealed])",
    interruption: "none (one-shot)",
    cleanup: "observer disconnected on route change/unmount",
    reduced: "never hidden",
  },
  {
    id: "reveal",
    section: "global",
    trigger: "IntersectionObserver (once)",
    target: "[data-reveal], [data-reveal=group] > [data-reveal-item] (opacity, translateY)",
    timing: "reveal 720 ms ease-enter, group stagger 70 ms (capped at 6)",
    owner: "CSS transition (MotionController)",
    interruption: "none",
    cleanup: "observer disconnected on route change/unmount",
    reduced: "never hidden",
  },
  {
    id: "ambient-visibility",
    section: "global",
    trigger: "IntersectionObserver on [data-ambient]; document visibilitychange",
    target: "sets [data-visible] (CSS loops run only then); html[data-tab-hidden] pauses all loops",
    timing: "n/a",
    owner: "MotionController",
    interruption: "n/a",
    cleanup: "observer + listener removed on unmount",
    reduced: "loops are not declared under reduced motion",
  },
  {
    id: "about-stack",
    section: "about",
    trigger: "press (aria-pressed) or mouse hover on a category label",
    target: "skill chips (opacity, translateY, border-color)",
    timing: "base 240 ms ease-standard",
    owner: "AboutStack state",
    interruption: "latest press/hover wins",
    cleanup: "React state",
    reduced: "translate removed; dimming kept (information, not motion)",
  },
  {
    id: "about-code",
    section: "about",
    trigger: "[data-visible] on the code card",
    target: "caret blink",
    timing: "1.1 s steps(1) loop while visible",
    owner: "CSS",
    interruption: "n/a",
    cleanup: "stops when not visible / tab hidden",
    reduced: "no blink",
  },
  {
    id: "projects-filter",
    section: "projects",
    trigger: "filter button press",
    target: "re-keyed list: [data-project] (opacity, translateY) with --i stagger",
    timing: "slow 420 ms ease-enter, 70 ms stagger",
    owner: "CSS animation on mount of the new list (old list unmounts: no stale tween)",
    interruption: "rapid presses remount the list; nothing accumulates",
    cleanup: "unmount",
    reduced: "instant swap",
  },
  {
    id: "projects-hover",
    section: "projects",
    trigger: "hover on fine pointers",
    target: ".project-tilt (translateY lift) and image scale",
    timing: "slow 420 ms ease-standard",
    owner: "CSS",
    interruption: "hover out reverses",
    cleanup: "n/a",
    reduced: "none",
  },
  {
    id: "journey-rail",
    section: "journey",
    trigger: "scroll (scheduler) while the timeline is near the viewport",
    target: "--journey-progress (scaleY of the rail), [data-reached] on milestones",
    timing: "follows scroll directly (no easing), dots 240 ms",
    owner: "MotionController journey subscriber",
    interruption: "reverses with scroll",
    cleanup: "unsubscribe + observer disconnect",
    reduced: "rail full, all milestones reached",
  },
  {
    id: "contact-desk",
    section: "contact",
    trigger: "lamp toggle press; envelope press; steam idle while visible",
    target: "glow opacity, bulb fill, flap scaleY, steam opacity/translateY",
    timing: "slow 420 ms; steam 6 s drift loop",
    owner: "ContactDesk state + CSS",
    interruption: "toggle reverses mid-transition",
    cleanup: "loop pauses off screen / hidden tab",
    reduced: "no steam loop; toggles are instant",
  },
  {
    id: "nav-active",
    section: "nav",
    trigger: "IntersectionObserver on the home sections",
    target: "aria-current underline (scaleX)",
    timing: "base 240 ms",
    owner: "useActiveSection",
    interruption: "latest section wins",
    cleanup: "observer disconnected on unmount",
    reduced: "instant",
  },
  {
    id: "footer",
    section: "footer",
    trigger: "reveal (once); icon hover; back-to-top press",
    target: "footer block; link arrows (translateY); window scroll",
    timing: "reveal 720 ms; hover 150 ms; smooth scroll",
    owner: "MotionController / CSS / BackToTop",
    interruption: "user scroll interrupts smooth scroll (native)",
    cleanup: "n/a",
    reduced: "instant jump to top, focus moved to the top",
  },
];
