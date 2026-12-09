"use client";
/**
 * Reveal presets: the only place block, text and image reveals are defined (Reveal, RevealText,
 * RevealImage use these). Each section picks a different preset, so the page never repeats one
 * fade-up everywhere (DESIGN.md §7, docs/SECTION_ANIMATION_MAP.md).
 */
import type { SplitText as SplitTextType } from "gsap/SplitText";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { currentTier, DURATION, EASE, STAGGER, TRIGGER } from "./config";
import { scramble } from "./text-effects";

export type BlockVariant = "rise" | "fade" | "slide" | "tilt" | "draw";
export type TextVariant = "lines" | "words" | "chars" | "float" | "cross" | "scrub" | "decrypt";
export type ImageVariant = "curtain" | "frame" | "scrub";

/**
 * Elements already on screen when motion starts stay as they are (deep links, back navigation).
 * Inside an afterPlacement batch the answer comes from the batch's single read pass.
 */
export function alreadyVisible(el: Element) {
  const known = measured.get(el);
  return known ?? el.getBoundingClientRect().top < window.innerHeight * 0.9;
}

type ContextSafe = <T extends (...args: never[]) => unknown>(fn: T) => T;
type Job = { run: () => void; measure?: Element; live: boolean };

let queue: Job[] = [];
/** Off-screen setups waiting for idle time (see flush). */
let later: Job[] = [];
let idle = 0;
const measured = new Map<Element, boolean>();

/** Setups still waiting for idle time (diagnostics: window.__motion.pending). */
export const pendingSetups = () => later.filter((job) => job.live).length;

// Safari has no requestIdleCallback: a short timeout still lets the first paint go first.
const requestIdle = (fn: (deadline?: IdleDeadline) => void): number =>
  typeof window.requestIdleCallback === "function"
    ? window.requestIdleCallback(fn, { timeout: 600 })
    : window.setTimeout(fn, 32);

/**
 * One batch per commit. Every element the setups will ask about is measured first (one layout
 * pass). Setups for content on screen, and setups without an element, run at once, before paint.
 * The rest (content further down) only matters once the visitor scrolls, so it is set up in idle
 * time, a few at a time: creating a scroll-triggered tween reads computed styles and layout right
 * after the previous one wrote them, and doing them all inside the hydration task blocked the main
 * thread for most of a second on a mid-range phone (docs/PERFORMANCE_REPORT.md). Each deferred
 * setup measures its element again first: if it reached the screen in the meantime, the content
 * simply stays as rendered (the same rule as alreadyVisible), so nothing ever disappears.
 */
function flush() {
  const jobs = queue;
  queue = [];
  const fold = window.innerHeight * 0.9;
  for (const job of jobs)
    if (job.live && job.measure) measured.set(job.measure, job.measure.getBoundingClientRect().top < fold);
  try {
    for (const job of jobs) {
      if (!job.live) continue;
      if (job.measure && !measured.get(job.measure)) later.push(job);
      else job.run();
    }
  } finally {
    measured.clear();
  }
  if (later.length && !idle) idle = requestIdle(drain);
}

function drain(deadline?: IdleDeadline) {
  idle = 0;
  const until = performance.now() + Math.min(12, deadline?.timeRemaining() ?? 12);
  try {
    while (later.length && performance.now() < until) {
      const job = later.shift()!;
      if (job.live) job.run();
    }
  } finally {
    // One failing setup must not strand the others.
    later = later.filter((job) => job.live);
    if (later.length) idle = requestIdle(drain);
  }
}

/**
 * Run `setup` once the current React commit has finished, before the browser paints. On a
 * client-side navigation the router scrolls the new page into place (to the top, or to the hash)
 * in the same commit but AFTER the children's layout effects, so anything that depends on what is
 * on screen (alreadyVisible, the journey rail's starting state) must be measured after that scroll;
 * measured earlier it sees the previous page's scroll position. A microtask runs after the whole
 * commit and still before paint, so nothing flashes. All setups of one commit share that microtask;
 * `measure` (the element the setup will pass to alreadyVisible) is read up front, and a setup whose
 * element is off screen waits for idle time (see flush).
 * `contextSafe` (from useGSAP) keeps whatever `setup` creates inside the component's GSAP context.
 * Returns the cleanup for useGSAP.
 */
export function afterPlacement(contextSafe: ContextSafe | undefined, setup: () => void, measure?: Element) {
  const job: Job = { run: contextSafe ? contextSafe(setup) : setup, measure, live: true };
  if (queue.push(job) === 1) queueMicrotask(flush);
  return () => {
    job.live = false;
  };
}

/** The GSAP context the caller is running in (useGSAP's), if any. Not in GSAP's type definitions. */
const currentContext = () => (gsap.core as unknown as { context?: () => gsap.Context | undefined }).context?.();

/**
 * Once-only reveals are built when their trigger is reached, not up front. Building a
 * scroll-triggered tween reads computed styles and layout (and renders its starting state) on the
 * spot; dozens of them in a row made the page's first seconds on a phone a chain of forced style
 * and layout passes (docs/PERFORMANCE_REPORT.md). Until then the targets only carry
 * [data-reveal="pending"] (opacity 0, globals.css) and a plain ScrollTrigger watches the trigger:
 * one attribute write, no tween, no style reads. When reached, `build` creates the tween (which
 * sets its own starting state) in the same frame as the attribute goes, so nothing flashes.
 * Opacity, not visibility: pending links and buttons stay in the tab order and the accessibility
 * tree, and one that receives focus before the scroll reaches it is shown at once, in place.
 * Everything stays in the caller's GSAP context: an unmount kills the trigger and anything built,
 * and never leaves content hidden.
 */
function whenReached(trigger: Element, start: string, hidden: Element[], build: () => void) {
  const ctx = currentContext();
  let done = false; // focus may show it first; the trigger then finds it done (and retires)
  const show = () => {
    done = true;
    hidden.forEach((el) => {
      el.removeAttribute("data-reveal");
      el.removeEventListener("focusin", show);
    });
  };
  const play = () => {
    if (done) return;
    const run = () => {
      build();
      show();
    };
    if (ctx) ctx.add(run);
    else run();
  };
  hidden.forEach((el) => {
    el.setAttribute("data-reveal", "pending");
    // Focus (keyboard, a press, assistive tech) shows it in place at once, without the reveal's
    // offset: content being interacted with must not move (a press would miss its own release).
    el.addEventListener("focusin", show);
  });
  ctx?.add(() => show); // a function returned inside a context runs when the context reverts
  ScrollTrigger.create({ trigger, start, once: true, onEnter: play });
}

// Opacity, never autoAlpha (visibility): a control being revealed stays focusable and clickable;
// hidden mid-reveal, it would drop the focus that revealed it or let a click fall through.
const BLOCK_FROM: Record<BlockVariant, gsap.TweenVars> = {
  rise: { opacity: 0, y: 28 },
  fade: { opacity: 0 },
  slide: { opacity: 0, x: -28 },
  tilt: { opacity: 0, y: 36, rotationX: -14, transformPerspective: 900, transformOrigin: "50% 100%" },
  draw: { scaleX: 0, transformOrigin: "0% 50%" },
};

/** One-shot block reveal (optionally staggered over `targets`), built when reached. */
export function blockReveal(trigger: Element, targets: Element | Element[], variant: BlockVariant, delay = 0, onStart?: () => void) {
  const list = Array.isArray(targets) ? targets : [targets];
  const to: gsap.TweenVars =
    variant === "draw" ? { scaleX: 1 } : { opacity: 1, x: 0, y: 0, rotationX: 0 };
  whenReached(trigger, TRIGGER.start, list, () =>
    gsap.fromTo(list, BLOCK_FROM[variant], {
      ...to,
      duration: variant === "draw" ? DURATION.editorial : DURATION.reveal,
      ease: variant === "draw" ? EASE.editorial : EASE.enter,
      stagger: { each: STAGGER.base, amount: Math.min(0.5, STAGGER.base * 6) },
      delay,
      clearProps: variant === "draw" ? "" : "transform",
      onStart,
    }),
  );
}

/**
 * The text variant actually played. Phones: the scrub restyles every word on every scroll frame,
 * so the paragraph is revealed once instead (and, like every once-only reveal, is left alone
 * when already on screen; see splitReveal).
 */
export const textVariantFor = (variant: TextVariant): TextVariant =>
  variant === "scrub" && currentTier() === "mobile" ? "lines" : variant;

/**
 * Split text reveal (RevealText). The scrub variant follows the scroll from the start; the others
 * split and play when reached (whenReached). Lines re-split on resize and font load (autoSplit):
 * the reveal is returned from onSplit, so SplitText carries its progress over and a finished
 * reveal stays finished.
 */
export function splitReveal(el: HTMLElement, requested: TextVariant, delay = 0) {
  // Labels decrypt (no split, no layout work: cheap on every tier).
  if (requested === "decrypt")
    return whenReached(el, TRIGGER.editorialStart, [el], () => {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, delay, ease: EASE.enter });
      scramble(el, { delay });
    });
  // Phones: no split. Splitting measures every line and multiplies the elements a reveal styles,
  // all of it inside a scroll frame; the block rises once instead.
  if (currentTier() === "mobile") return blockReveal(el, el, "rise", delay);
  const variant = textVariantFor(requested);
  const lines = variant === "lines" || variant === "cross";
  // float: letters rise from below their own line, so each line is a mask (they never cross the
  // text underneath while stretched).
  const masked = lines || variant === "float";
  const split = () =>
    SplitText.create(el, {
      type: lines ? "lines" : variant === "float" ? "lines,words,chars" : variant === "chars" ? "words,chars" : "words",
      mask: masked ? "lines" : undefined,
      linesClass: "split-line",
      autoSplit: masked,
      aria: "auto",
      onSplit: (self) => textReveal(el, self, variant, delay),
    });
  if (variant === "scrub") split();
  else whenReached(el, TRIGGER.editorialStart, [el], split);
}

/**
 * Text reveal on a SplitText result (see splitReveal: the once-only variants are created when
 * reached, so they play at once). Returned so autoSplit can re-create it on re-split.
 */
export function textReveal(trigger: Element, split: SplitTextType, variant: TextVariant, delay = 0) {
  // Every once-only variant is a combination (React Bits patterns on GSAP: SplitText + BlurText,
  // ScrollFloat, ScrollReveal): movement plus a short blur that clears as the text lands. The blur
  // is removed at the end (clearProps), so no finished text keeps a filter layer.
  switch (variant) {
    case "lines":
      // Masked lines rise out of a soft focus.
      return gsap.fromTo(
        split.lines,
        { yPercent: 108, filter: "blur(6px)" },
        {
          yPercent: 0,
          filter: "blur(0px)",
          duration: DURATION.editorial,
          ease: EASE.editorial,
          stagger: STAGGER.loose,
          delay,
          clearProps: "filter",
        },
      );
    case "words":
      // BlurText: words rise with a slight turn while they come into focus.
      return gsap.fromTo(
        split.words,
        { yPercent: 60, rotation: 3, opacity: 0, filter: "blur(10px)" },
        {
          yPercent: 0,
          rotation: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: DURATION.reveal + 0.15,
          ease: EASE.enter,
          stagger: STAGGER.tight + 0.01,
          delay,
          clearProps: "filter",
        },
      );
    case "cross":
      // A closing statement: masked lines glide in toward each other (alternate sides), in focus.
      return gsap.fromTo(
        split.lines,
        { xPercent: (i: number) => (i % 2 ? 12 : -12), opacity: 0, filter: "blur(8px)" },
        {
          xPercent: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: DURATION.section,
          ease: EASE.editorial,
          stagger: STAGGER.loose * 1.5,
          delay,
          clearProps: "filter",
        },
      );
    case "chars":
      // Letters flip up toward the reader (rotateX) while rising and sharpening.
      return gsap.fromTo(
        split.chars,
        { yPercent: 40, rotationX: -80, opacity: 0, filter: "blur(4px)", transformPerspective: 600, transformOrigin: "50% 100%" },
        {
          yPercent: 0,
          rotationX: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.7,
          ease: EASE.enter,
          stagger: 0.02,
          delay,
          // The perspective stays in the computed transform otherwise (matrix3d in Firefox/WebKit).
          clearProps: "filter,transform",
        },
      );
    case "float":
      // ScrollFloat: letters spring up stretched tall and narrow, then settle to their shape.
      return gsap.fromTo(
        split.chars,
        { yPercent: 120, scaleY: 2.3, scaleX: 0.7, opacity: 0, transformOrigin: "50% 0%" },
        {
          yPercent: 0,
          scaleY: 1,
          scaleX: 1,
          opacity: 1,
          duration: 1,
          ease: "back.out(1.6)",
          stagger: 0.025,
          delay,
          clearProps: "transform",
        },
      );
    case "scrub":
      // ScrollReveal: words brighten from muted to full as the paragraph rises, and the paragraph
      // straightens from a slight tilt. No per-word blur here: a filter restyled on every scroll
      // frame across a whole paragraph costs frames (docs/PERFORMANCE_REPORT.md).
      gsap.fromTo(
        trigger,
        { rotation: 1.5, transformOrigin: "0% 50%" },
        {
          rotation: 0,
          ease: EASE.scrub,
          scrollTrigger: { trigger, start: "top 92%", end: "top 55%", scrub: 0.6 },
        },
      );
      return gsap.fromTo(
        split.words,
        { opacity: 0.22 },
        {
          opacity: 1,
          ease: EASE.scrub,
          stagger: 0.05,
          scrollTrigger: { trigger, start: "top 82%", end: "bottom 52%", scrub: 0.6 },
        },
      );
    case "decrypt":
      return undefined; // handled by splitReveal (no split)
  }
}

/**
 * Image mask reveals: the frame opens (clip-path) while the inner layer settles from a slight
 * zoom; with `parallax` the inner layer also drifts against the scroll. Independent tweens (a
 * ScrollTrigger cannot live on a tween nested in a timeline).
 */
export function imageReveal(root: Element, inner: Element, variant: ImageVariant, parallax = 0) {
  const settle = parallax ? 1 + (parallax * 2.2) / 100 : 1;
  if (variant === "scrub") {
    // Fully open by the time the image reaches the middle of the viewport.
    const st = { trigger: root, start: "top 94%", end: "top 52%", scrub: 0.8 };
    gsap.fromTo(
      root,
      { clipPath: "inset(7% 6% 7% 6% round 16px)" },
      { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: EASE.scrub, scrollTrigger: st },
    );
    gsap.fromTo(inner, { scale: settle + 0.08 }, { scale: settle, ease: EASE.scrub, scrollTrigger: { ...st } });
  } else {
    const from = variant === "curtain" ? "inset(100% 0% 0% 0%)" : "inset(8% 8% 8% 8%)";
    whenReached(root, TRIGGER.start, [root], () => {
      gsap.fromTo(
        root,
        { clipPath: from },
        { clipPath: "inset(0% 0% 0% 0%)", duration: DURATION.section, ease: EASE.editorial },
      );
      gsap.fromTo(
        inner,
        { scale: settle + 0.14 },
        { scale: settle, duration: DURATION.section + 0.3, ease: EASE.editorial },
      );
    });
  }
  if (parallax) imageParallax(root, inner, parallax, false);
}

/** Scroll depth for an image's inner layer only (frame and layout stay put). */
export function imageParallax(root: Element, inner: Element, amount: number, setScale = true) {
  if (setScale) gsap.set(inner, { scale: 1 + (amount * 2.2) / 100 });
  return gsap.fromTo(
    inner,
    { yPercent: -amount },
    {
      yPercent: amount,
      ease: EASE.scrub,
      immediateRender: !setScale ? false : true,
      scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true },
    },
  );
}
