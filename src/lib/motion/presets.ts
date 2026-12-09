"use client";
/**
 * Reveal presets: the only place block, text and image reveals are defined (Reveal, RevealText,
 * RevealImage use these). Each section picks a different preset, so the page never repeats one
 * fade-up everywhere (DESIGN.md §7, docs/SECTION_ANIMATION_MAP.md).
 */
import type { SplitText as SplitTextType } from "gsap/SplitText";
import { gsap } from "@/lib/gsap";
import { DURATION, EASE, STAGGER, TRIGGER } from "./config";

export type BlockVariant = "rise" | "fade" | "slide" | "tilt" | "draw";
export type TextVariant = "lines" | "words" | "chars" | "cross" | "scrub";
export type ImageVariant = "curtain" | "frame" | "scrub";

/** Elements already on screen when motion starts stay as they are (deep links, back navigation). */
export function alreadyVisible(el: Element) {
  return el.getBoundingClientRect().top < window.innerHeight * 0.9;
}

type ContextSafe = <T extends (...args: never[]) => unknown>(fn: T) => T;

/**
 * Run `setup` once the current React commit has finished, before the browser paints. On a
 * client-side navigation the router scrolls the new page into place (to the top, or to the hash)
 * in the same commit but AFTER the children's layout effects, so anything that depends on what is
 * on screen (alreadyVisible, the journey rail's starting state) must be measured after that scroll;
 * measured earlier it sees the previous page's scroll position. A microtask runs after the whole
 * commit and still before paint, so nothing flashes. `contextSafe` (from useGSAP) keeps whatever
 * `setup` creates inside the component's GSAP context. Returns the cleanup for useGSAP.
 */
export function afterPlacement(contextSafe: ContextSafe | undefined, setup: () => void) {
  let live = true;
  const run = () => {
    if (live) setup();
  };
  queueMicrotask(contextSafe ? contextSafe(run) : run);
  return () => {
    live = false;
  };
}

const BLOCK_FROM: Record<BlockVariant, gsap.TweenVars> = {
  rise: { autoAlpha: 0, y: 28 },
  fade: { autoAlpha: 0 },
  slide: { autoAlpha: 0, x: -28 },
  tilt: { autoAlpha: 0, y: 36, rotationX: -14, transformPerspective: 900, transformOrigin: "50% 100%" },
  draw: { scaleX: 0, transformOrigin: "0% 50%" },
};

/** One-shot block reveal (optionally staggered over `targets`). */
export function blockReveal(trigger: Element, targets: gsap.TweenTarget, variant: BlockVariant, delay = 0, onStart?: () => void) {
  const to: gsap.TweenVars =
    variant === "draw" ? { scaleX: 1 } : { autoAlpha: 1, x: 0, y: 0, rotationX: 0 };
  return gsap.fromTo(targets, BLOCK_FROM[variant], {
    ...to,
    duration: variant === "draw" ? DURATION.editorial : DURATION.reveal,
    ease: variant === "draw" ? EASE.editorial : EASE.enter,
    stagger: { each: STAGGER.base, amount: Math.min(0.5, STAGGER.base * 6) },
    delay,
    clearProps: variant === "draw" ? "" : "transform",
    onStart,
    scrollTrigger: { trigger, start: TRIGGER.start, once: true },
  });
}

/** Text reveal on a SplitText result. Returned so autoSplit can re-create it on re-split. */
export function textReveal(trigger: Element, split: SplitTextType, variant: TextVariant, delay = 0) {
  switch (variant) {
    case "lines":
      return gsap.from(split.lines, {
        yPercent: 108,
        duration: DURATION.editorial,
        ease: EASE.editorial,
        stagger: STAGGER.loose,
        delay,
        scrollTrigger: { trigger, start: TRIGGER.editorialStart, once: true },
      });
    case "words":
      return gsap.from(split.words, {
        yPercent: 60,
        rotation: 3,
        autoAlpha: 0,
        duration: DURATION.reveal,
        ease: EASE.enter,
        stagger: STAGGER.tight,
        delay,
        scrollTrigger: { trigger, start: TRIGGER.editorialStart, once: true },
      });
    case "cross":
      // A closing statement: masked lines glide in toward each other (alternate sides), calmly.
      return gsap.from(split.lines, {
        xPercent: (i: number) => (i % 2 ? 12 : -12),
        autoAlpha: 0,
        duration: DURATION.section,
        ease: EASE.editorial,
        stagger: STAGGER.loose * 1.5,
        delay,
        scrollTrigger: { trigger, start: TRIGGER.editorialStart, once: true },
      });
    case "chars":
      return gsap.from(split.chars, {
        yPercent: 40,
        autoAlpha: 0,
        duration: 0.6,
        ease: EASE.enter,
        stagger: 0.018,
        delay,
        scrollTrigger: { trigger, start: TRIGGER.editorialStart, once: true },
      });
    case "scrub":
      // Reading follows the scroll: words brighten from muted to full as the paragraph rises.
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
    gsap.fromTo(
      root,
      { clipPath: from },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: DURATION.section,
        ease: EASE.editorial,
        scrollTrigger: { trigger: root, start: TRIGGER.start, once: true },
      },
    );
    gsap.fromTo(
      inner,
      { scale: settle + 0.14 },
      {
        scale: settle,
        duration: DURATION.section + 0.3,
        ease: EASE.editorial,
        scrollTrigger: { trigger: root, start: TRIGGER.start, once: true },
      },
    );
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
