"use client";
/**
 * Section-level ambient accents (decorative, aria-hidden), all CSS loops on transform/opacity:
 *  - pulse: small indicators that breathe out of phase;
 *  - beam: a short light travelling slowly along a hairline (footer).
 * Each instance pauses while off screen (useMotionVisibility) and with the hidden tab.
 */
import { useRef } from "react";
import { useMotionVisibility } from "@/hooks/useMotionVisibility";
import { cn } from "@/lib/utils";

export function AmbientMotion({ variant, className }: { variant: "pulse" | "beam"; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotionVisibility(ref);
  return (
    <div ref={ref} aria-hidden="true" data-ambient className={cn("ambient", `ambient--${variant}`, className)}>
      {variant === "beam" ? (
        <span className="ambient-beam" />
      ) : (
        <>
          <span className="ambient-pulse ambient-pulse--a" />
          <span className="ambient-pulse ambient-pulse--b" />
          <span className="ambient-pulse ambient-pulse--c" />
        </>
      )}
    </div>
  );
}
