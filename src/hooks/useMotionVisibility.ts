"use client";
/**
 * Marks an element [data-visible] while it intersects the viewport. CSS ambient loops inside it run
 * only then (they are paused, not reset, otherwise: no jump when they come back). `onChange` lets
 * a caller follow the same signal; the hidden tab is handled globally (html[data-tab-hidden]).
 */
import { useEffect, type RefObject } from "react";

export function useMotionVisibility(ref: RefObject<Element | null>, onChange?: (visible: boolean) => void, margin = "15%") {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        el.toggleAttribute("data-visible", entry.isIntersecting);
        onChange?.(entry.isIntersecting);
      },
      { rootMargin: `${margin} 0px ${margin} 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, onChange, margin]);
}
