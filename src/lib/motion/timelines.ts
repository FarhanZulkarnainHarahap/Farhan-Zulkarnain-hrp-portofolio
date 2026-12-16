"use client";
/**
 * Multi-element choreography (docs/SECTION_ANIMATION_MAP.md). Each builder is called inside a
 * useGSAP scope, so every tween, ScrollTrigger and SplitText it creates is reverted on unmount.
 */
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { DURATION, EASE, STAGGER, type MotionTier } from "./config";
import { scramble } from "./text-effects";

const q = (root: Element, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

/**
 * Page entrance for standalone pages (/about, /projects, /journey, /contact, case studies):
 * eyebrow → H1 lines (desktop) → accent line draws → lead → actions → status, visual clips open.
 * Elements are pre-hidden by CSS until html.motion-ready, so there is no flash.
 */
export function pageEntrance(root: HTMLElement, tier: MotionTier) {
  const tl = gsap.timeline({ defaults: { ease: EASE.enter } });
  const eyebrow = q(root, '[data-intro="eyebrow"]');
  const line = q(root, "[data-intro-line]");
  const lead = q(root, '[data-intro="lead"]');
  const cta = q(root, '[data-intro="cta"]');
  const status = q(root, '[data-intro="status"]');
  const visual = q(root, '[data-intro="visual"]');
  const h1 = root.querySelector<HTMLElement>("h1");

  if (eyebrow.length) {
    tl.fromTo(eyebrow, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 0);
    // The label decrypts (text-effects.ts → scramble), once.
    eyebrow.forEach((el) => tl.call(() => void scramble(el), undefined, 0));
  }
  if (h1 && tier === "desktop") {
    const split = SplitText.create(h1, { type: "lines", mask: "lines", aria: "auto" });
    gsap.set(h1, { autoAlpha: 1 });
    // Lines rise out of a soft focus (the same combination as the section headings).
    tl.fromTo(
      split.lines,
      { yPercent: 108, filter: "blur(6px)" },
      { yPercent: 0, filter: "blur(0px)", duration: DURATION.editorial, ease: EASE.editorial, stagger: 0.09, clearProps: "filter" },
      0.06,
    );
    // Fixed line breaks must not outlive the reveal (resizing would reflow them wrongly).
    tl.call(() => split.revert(), undefined, ">");
  }
  if (line.length)
    tl.fromTo(line, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.9, ease: EASE.editorial }, 0.3);
  if (lead.length) tl.fromTo(lead, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.75, stagger: STAGGER.base }, 0.36);
  if (cta.length) {
    gsap.set(cta, { autoAlpha: 1 });
    tl.fromTo(
      cta.flatMap((el) => Array.from(el.children)),
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.6, stagger: STAGGER.base, clearProps: "transform" },
      0.5,
    );
  }
  if (status.length) tl.fromTo(status, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: STAGGER.base }, 0.62);
  if (visual.length)
    tl.fromTo(
      visual,
      { autoAlpha: 1, clipPath: "inset(0% 0% 100% 0%)" },
      { clipPath: "inset(0% 0% 0% 0%)", duration: DURATION.section, ease: EASE.editorial, clearProps: "clipPath" },
      0.18,
    );
  return tl;
}

/**
 * Journey rail: the line fills with the scroll (both directions), the tip carries a light, and each
 * milestone switches on as it crosses the reading line ([data-reached]); the latest one reached is
 * [data-current]. CSS turns those attributes into the dot, date and description transitions.
 */
export function journeyRail(list: HTMLElement) {
  const progress = list.querySelector<HTMLElement>("[data-journey-progress]");
  const tip = list.querySelector<HTMLElement>("[data-journey-tip]");
  const milestones = q(list, "[data-milestone]");
  const line = "top 62%";
  if (progress)
    gsap.fromTo(
      progress,
      { scaleY: 0 },
      { scaleY: 1, ease: EASE.scrub, scrollTrigger: { trigger: list, start: line, end: "bottom 62%", scrub: 0.4 } },
    );
  const rail = list.querySelector<HTMLElement>(".journey__rail");
  if (tip && rail)
    // Transform only: the tip travels the rail's measured height (re-measured on refresh).
    gsap.fromTo(
      tip,
      { y: 0 },
      {
        y: () => rail.offsetHeight,
        ease: EASE.scrub,
        // A ScrollTrigger option (re-reads y() on every refresh), not a tween property.
        scrollTrigger: { trigger: list, start: line, end: "bottom 62%", scrub: 0.4, invalidateOnRefresh: true },
      },
    );
  const setCurrent = () => {
    const reached = milestones.filter((m) => m.hasAttribute("data-reached"));
    milestones.forEach((m) => m.toggleAttribute("data-current", m === reached.at(-1)));
  };
  // Milestones already above the line when the rail starts (deep link, back navigation) are reached.
  const lineY = window.innerHeight * 0.62;
  milestones.forEach((m) => m.toggleAttribute("data-reached", m.getBoundingClientRect().top < lineY));
  setCurrent();
  milestones.forEach((m) =>
    ScrollTrigger.create({
      trigger: m,
      start: line,
      onEnter: () => (m.setAttribute("data-reached", ""), setCurrent()),
      onLeaveBack: () => (m.removeAttribute("data-reached"), setCurrent()),
    }),
  );
}
