"use client";
/**
 * Pointer-aware card (Motion for React springs; brief §07 amplitudes):
 *  - the card lifts (AMPLITUDE.cardLift px) and tilts toward the pointer (max AMPLITUDE.cardTilt°);
 *  - --card-px/--card-py (−1…1, spring-smoothed) let CSS shift the media layer a few px;
 *    --gx/--gy place the pointer light and the border highlight;
 *  - leaving the card springs everything back; rapid enter/leave just retargets the springs, so a
 *    hover can be interrupted at any point without a jump.
 *
 * Two layers: the outer element is the static hit area (it never moves, so a lifted card cannot
 * slide out from under the pointer and flicker at its edge); the inner body carries the spring
 * transform, the pointer light and the edge highlight. No React state is touched per pointer move.
 * Fine pointers only; on touch the card is static (CSS gives :active feedback). Reveals (GSAP) and
 * the media hover (CSS, .card-media) live on further inner layers. At rest the transform is `none`
 * (no permanent compositor layer); the perspective is only added while the card is tilted.
 *
 * `bleed` extends the lit surface a little beyond the content (negative margin + equal padding),
 * for cards whose content sits on the page background with no frame of its own.
 */
import { m, useMotionValueEvent, useSpring } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { usePointerEffects } from "@/hooks/useMotionTier";
import { AMPLITUDE, SPRING } from "@/lib/motion/config";
import { cn } from "@/lib/utils";

const withPerspective = (_: unknown, generated: string) => (generated ? `perspective(1100px) ${generated}` : "none");

export function InteractiveCard({
  children,
  className,
  bodyClassName,
  tilt = AMPLITUDE.cardTilt,
  lift = AMPLITUDE.cardLift,
  bleed = false,
}: {
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  tilt?: number;
  lift?: number;
  bleed?: boolean;
}) {
  const enabled = usePointerEffects();
  const ref = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(0, SPRING.tilt);
  const rotateY = useSpring(0, SPRING.tilt);
  const y = useSpring(0, SPRING.hover);
  const px = useSpring(0, SPRING.tilt);
  const py = useSpring(0, SPRING.tilt);
  useMotionValueEvent(px, "change", (v) => ref.current?.style.setProperty("--card-px", v.toFixed(3)));
  useMotionValueEvent(py, "change", (v) => ref.current?.style.setProperty("--card-py", v.toFixed(3)));

  const rest = () => {
    rotateX.set(0);
    rotateY.set(0);
    y.set(0);
    px.set(0);
    py.set(0);
    ref.current?.removeAttribute("data-hover");
  };
  // Capability lost mid-hover (window resized to a touch layout, reduced motion switched on).
  useEffect(() => {
    if (enabled) return;
    for (const value of [rotateX, rotateY, y, px, py]) value.jump(0);
    ref.current?.removeAttribute("data-hover");
  }, [enabled, rotateX, rotateY, y, px, py]);

  return (
    <div
      ref={ref}
      data-motion="card"
      className={cn("interactive-card", bleed && "interactive-card--bleed", className)}
      onPointerEnter={(event) => {
        if (!enabled || event.pointerType !== "mouse") return;
        y.set(-lift);
        ref.current?.setAttribute("data-hover", "");
      }}
      onPointerMove={(event) => {
        if (!enabled || event.pointerType !== "mouse" || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        if (tilt) {
          rotateX.set(-ny * tilt);
          rotateY.set(nx * tilt);
        }
        px.set(nx);
        py.set(ny);
        ref.current.style.setProperty("--gx", `${((nx + 1) / 2) * 100}%`);
        ref.current.style.setProperty("--gy", `${((ny + 1) / 2) * 100}%`);
      }}
      onPointerLeave={rest}
    >
      <m.div
        className={cn("interactive-card__body", bodyClassName)}
        style={{ rotateX, rotateY, y }}
        transformTemplate={withPerspective}
      >
        {children}
        <span aria-hidden="true" className="pointer-glow" />
      </m.div>
    </div>
  );
}
