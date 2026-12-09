"use client";
/**
 * Editorial transition between home sections (replaces the flat border-top): a hairline that draws
 * itself with the scroll from the chosen side, a caption that slides in and decrypts, and a small marker that
 * breathes while idle. Each section passes its own direction, so no two transitions are identical.
 */
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { Container } from "@/components/ui/container";
import { EASE, motionAllowed } from "@/lib/motion/config";
import { afterPlacement, alreadyVisible } from "@/lib/motion/presets";
import { scramble } from "@/lib/motion/text-effects";
import { useMotionVisibility } from "@/hooks/useMotionVisibility";
import { cn } from "@/lib/utils";

export function SectionTransition({
  label,
  from = "left",
  className,
}: {
  label: string;
  from?: "left" | "right" | "center";
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  useMotionVisibility(root);
  useGSAP(
    (_, contextSafe) => {
      const el = root.current;
      if (!el || !motionAllowed()) return;
      // Set up with the page's other reveals (presets.ts → afterPlacement): off screen, in idle time.
      return afterPlacement(contextSafe, () => {
        const line = el.querySelector(".section-transition__line");
        const caption = el.querySelector(".section-transition__caption");
        const origin = from === "left" ? "0% 50%" : from === "right" ? "100% 50%" : "50% 50%";
        gsap.fromTo(
          line,
          { scaleX: 0, transformOrigin: origin },
          { scaleX: 1, ease: EASE.scrub, scrollTrigger: { trigger: el, start: "top 96%", end: "top 55%", scrub: 0.5 } },
        );
        // A caption already on screen stays as rendered (it would flash out and back in).
        if (alreadyVisible(el)) return;
        // The caption slides in and decrypts (text-effects.ts → scramble), once.
        gsap.fromTo(
          caption,
          { opacity: 0, x: from === "right" ? 24 : -24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.8,
            ease: EASE.enter,
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
            onStart: () => void (caption && scramble(caption, { duration: 0.8 })),
          },
        );
      }, el);
    },
    { scope: root },
  );
  return (
    <div ref={root} aria-hidden="true" data-ambient className={cn("section-transition", className)} data-from={from}>
      <Container size="wide" className="flex items-center gap-4">
        <span className="section-transition__marker" />
        <span className="section-transition__caption font-meta text-label text-muted uppercase">{label}</span>
        <span className="section-transition__line" />
      </Container>
    </div>
  );
}
