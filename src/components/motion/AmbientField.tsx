"use client";
/**
 * The page's ambient light (docs/MOTION_SYSTEM.md → Ambient). A fixed layer behind all content:
 *  - two light pools from the hero's world (lamp amber, city blue) and a faint grain texture,
 *    each drifting/breathing on its own CSS loop (different durations and phases, transform and
 *    opacity only, alternate direction so a loop never snaps back);
 *  - the mix follows the section in view: every <section data-tone="warm|cool|lamp|neutral">
 *    hands the field its tone through ScrollTrigger, crossfaded over ~1.4 s, so the page reads as
 *    one continuous space instead of stacked slabs.
 * Loops pause with the hidden tab (html[data-tab-hidden]); reduced motion keeps a still tone.
 */
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { EASE, motionAllowed } from "@/lib/motion/config";

type Tone = "warm" | "cool" | "lamp" | "neutral";
const TONES: Record<Tone, { warm: number; cool: number }> = {
  warm: { warm: 1, cool: 0.35 },
  cool: { warm: 0.3, cool: 1 },
  lamp: { warm: 1, cool: 0.15 },
  neutral: { warm: 0.5, cool: 0.55 },
};

export function AmbientField() {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const warm = el.querySelector(".ambient-field__warm");
      const cool = el.querySelector(".ambient-field__cool");
      const apply = (tone: Tone, instant = false) =>
        gsap.to([warm, cool], {
          autoAlpha: (i: number) => (i === 0 ? TONES[tone].warm : TONES[tone].cool),
          duration: instant || !motionAllowed() ? 0 : 1.4,
          ease: EASE.standard,
          overwrite: true,
        });
      apply("neutral", true);
      document.querySelectorAll<HTMLElement>("main [data-tone]").forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => self.isActive && apply((section.dataset.tone as Tone) ?? "neutral"),
        });
      });
    },
    { scope: root, dependencies: [pathname], revertOnUpdate: true },
  );

  return (
    <div ref={root} aria-hidden="true" className="ambient-field" data-motion="ambient-field">
      <div className="ambient-field__warm">
        <span className="ambient-orb ambient-orb--lamp" />
        <span className="ambient-orb ambient-orb--ember" />
      </div>
      <div className="ambient-field__cool">
        <span className="ambient-orb ambient-orb--city" />
        <span className="ambient-orb ambient-orb--dusk" />
      </div>
      <span className="ambient-grain" />
    </div>
  );
}
