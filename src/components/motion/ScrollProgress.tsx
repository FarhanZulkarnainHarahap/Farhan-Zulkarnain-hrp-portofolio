"use client";
/**
 * Reading progress: a hairline under the header that fills with the page scroll (scaleX, scrubbed
 * by ScrollTrigger on the document). Decorative (aria-hidden); hidden under reduced motion.
 */
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { EASE, motionAllowed } from "@/lib/motion/config";

export function ScrollProgress() {
  const bar = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    if (!bar.current || !motionAllowed()) return;
    gsap.fromTo(
      bar.current,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: EASE.scrub,
        scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.3 },
      },
    );
  });
  return <span ref={bar} aria-hidden="true" className="scroll-progress" data-motion="scroll-progress" />;
}
