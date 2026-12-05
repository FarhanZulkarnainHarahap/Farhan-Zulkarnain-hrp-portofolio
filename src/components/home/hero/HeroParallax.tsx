"use client";
/**
 * Pointer parallax for the hero (registry "hero-parallax"). Writes only two CSS variables on the
 * stage (--px, --py in −1..1); CSS turns them into `translate` on three depth planes (scene, copy,
 * dust) with an eased transition, so there is no animation loop and no conflict with the frame
 * player (which owns the canvas and the copy's opacity/transform). Fine pointers with motion
 * allowed only; resets when the pointer leaves or the tab hides.
 */
import { useEffect, useRef } from "react";

export function HeroParallax() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = anchor.current?.closest<HTMLElement>("[data-hero-stage]");
    if (!stage) return;
    const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!ok.matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const write = () => {
      frame = 0;
      stage.style.setProperty("--px", x.toFixed(3));
      stage.style.setProperty("--py", y.toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x = (event.clientX / window.innerWidth) * 2 - 1;
      y = (event.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(write);
    };
    const reset = () => {
      x = 0;
      y = 0;
      if (!frame) frame = requestAnimationFrame(write);
    };
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", reset);
      stage.style.removeProperty("--px");
      stage.style.removeProperty("--py");
    };
  }, []);

  return <span ref={anchor} hidden />;
}
