"use client";
/**
 * Hero choreography (docs/SECTION_ANIMATION_MAP.md → Hero). Owns every hero layer except the
 * frame canvas (hero-player) and the hotspots (HeroHotspots):
 *  1. Entrance, one GSAP timeline (~1.8 s, overlapping): the scene settles out of the dark (veil +
 *     scale), light and dust fade in, the navigation drops in (first load only), the heading rises
 *     line by line (desktop), then lead, actions, status and skip; finally [data-alive] switches on
 *     the CSS idle loops (scene breathing, drifting light, dust).
 *  2. Pointer parallax on three planes (background 4 px, middle 7 px, foreground 11 px; GSAP
 *     quickTo, eased back to rest on leave). The heading and copy never follow the pointer.
 *  3. Scroll (only when the pinned track is active): the copy fades out between 18 % and 38 % of the
 *     track, the dust drifts up faster than the scene, and the bottom of the stage dissolves into
 *     the page at the end of the track (continuity into About). If the frame player gives up
 *     (html.hero-scrub removed: manifest/frame failure), these tweens are reverted at once, so the
 *     static hero keeps its copy.
 * Reduced motion: nothing runs; the static hero is complete.
 */
import { useLayoutEffect, useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { AMPLITUDE, currentTier, DURATION, EASE, STAGGER } from "@/lib/motion/config";
import { useMouseParallax } from "@/hooks/useMouseParallax";
import { countUp, scramble } from "@/lib/motion/text-effects";
import { onIntroOpen } from "@/lib/motion/intro";

const LAYERS = [
  { selector: "[data-hero-scene]", amount: AMPLITUDE.heroBackground },
  { selector: "[data-hero-light]", amount: AMPLITUDE.heroMiddle },
  { selector: "[data-hero-dust]", amount: AMPLITUDE.heroForeground },
];

export function HeroMotion() {
  const anchor = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    stage.current = anchor.current?.closest<HTMLElement>("[data-hero-stage]") ?? null;
  }, []);
  useMouseParallax(stage, LAYERS);

  useGSAP(() => {
    const section = anchor.current?.closest<HTMLElement>("[data-hero]");
    const tier = currentTier();
    if (!section || tier === "reduced") return;
    const html = document.documentElement;
    const one = <T extends Element>(selector: string) => section.querySelector<T>(selector);
    const all = (selector: string) => Array.from(section.querySelectorAll<HTMLElement>(selector));
    const firstLoad = !html.classList.contains("motion-ready");
    // On a slow first load the pre-hide failsafe (app/layout.tsx) may already have shown the static
    // hero before this runs; playing the entrance then would hide it again and bring it back.
    const shownByFailsafe = firstLoad && !html.classList.contains("js-motion");

    // ── 1. Entrance ────────────────────────────────────────────────────────────────
    // Held while the site intro covers the page; plays the moment its panels open (lib/motion/intro.ts).
    const tl = gsap.timeline({ defaults: { ease: EASE.enter }, paused: true });
    const cancelIntroWait = onIntroOpen(() => tl.play());
    if (shownByFailsafe) tl.call(() => section.setAttribute("data-alive", ""));
    else {
      tl.fromTo(one(".hero__veil"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 1.2, ease: EASE.standard }, 0)
        .fromTo(one("[data-hero-scene]"), { scale: 1.06 }, { scale: 1, duration: DURATION.entrance + 0.2, ease: EASE.editorial }, 0)
        .fromTo(all("[data-hero-light], [data-hero-dust]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4, stagger: 0.25 }, 0.3);
      const header = document.querySelector<HTMLElement>("[data-site-header]");
      if (header && firstLoad)
        tl.fromTo(
          header,
          { yPercent: -100, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.8, clearProps: "transform,opacity,visibility" },
          0.2,
        );
      // Text combinations (React Bits patterns on GSAP): the eyebrow decrypts, the heading's lines
      // rise out of a soft focus, the lead's words come into focus one after another, and the
      // proof numbers count up. All once, on the entrance only.
      tl.fromTo(all('[data-intro="eyebrow"]'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.35);
      all('[data-intro="eyebrow"]').forEach((el) => tl.call(() => void scramble(el, { duration: 1 }), undefined, 0.35));
      const h1 = one<HTMLElement>("h1");
      if (h1 && tier === "desktop") {
        const split = SplitText.create(h1, { type: "lines", mask: "lines", aria: "auto" });
        gsap.set(h1, { autoAlpha: 1 });
        tl.fromTo(
          split.lines,
          { yPercent: 108, filter: "blur(8px)" },
          { yPercent: 0, filter: "blur(0px)", duration: DURATION.editorial, ease: EASE.editorial, stagger: 0.1, clearProps: "filter" },
          0.42,
        );
        tl.call(() => split.revert(), undefined, ">");
      }
      const lead = one<HTMLElement>('[data-intro="lead"]');
      if (lead && tier !== "mobile") {
        const words = SplitText.create(lead, { type: "words", aria: "auto" });
        gsap.set(lead, { autoAlpha: 1 });
        tl.fromTo(
          words.words,
          { opacity: 0, yPercent: 35, filter: "blur(8px)" },
          { opacity: 1, yPercent: 0, filter: "blur(0px)", duration: 0.7, stagger: 0.022, clearProps: "filter" },
          0.75,
        );
        tl.call(() => words.revert(), undefined, ">");
      } else if (lead) tl.fromTo(lead, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.75 }, 0.75);
      const cta = all('[data-intro="cta"]');
      gsap.set(cta, { autoAlpha: 1 });
      tl.fromTo(
        cta.flatMap((el) => Array.from(el.children)),
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.7, stagger: STAGGER.loose, clearProps: "transform" },
        0.9,
      );
      tl.fromTo(all('[data-intro="status"]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7 }, 1.05);
      all("[data-count]").forEach((el) => tl.call(() => void countUp(el), undefined, 1.05));
      tl.fromTo(one(".hero__skip"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 1.1);
      tl.call(() => section.setAttribute("data-alive", ""), undefined, 1.3);
    }

    // ── 3. Scroll choreography (pinned track only) ─────────────────────────────────
    if (!html.classList.contains("hero-scrub")) return cancelIntroWait;
    const travel = () => Math.max(1, section.offsetHeight - window.innerHeight);
    const at = (p: number) => () => `top+=${Math.round(travel() * p)} top`;
    const scroll = gsap.context(() => {
      gsap.fromTo(
        one(".hero__content"),
        { autoAlpha: 1, y: 0 },
        {
          autoAlpha: 0,
          y: -28,
          ease: EASE.scrub,
          immediateRender: false,
          scrollTrigger: { trigger: section, start: at(0.18), end: at(0.38), scrub: true, invalidateOnRefresh: true },
        },
      );
      gsap.fromTo(
        one("[data-hero-dust-scroll]"),
        { y: 0 },
        {
          y: () => -window.innerHeight * 0.22,
          ease: EASE.scrub,
          immediateRender: false,
          scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
        },
      );
      gsap.fromTo(
        one(".hero__fade"),
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          ease: EASE.scrub,
          immediateRender: false,
          scrollTrigger: { trigger: section, start: at(0.84), end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
        },
      );
    });
    const watch = new MutationObserver(() => {
      if (html.classList.contains("hero-scrub")) return;
      scroll.revert();
      watch.disconnect();
    });
    watch.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => {
      cancelIntroWait();
      watch.disconnect();
    };
  });

  return <span ref={anchor} hidden />;
}
