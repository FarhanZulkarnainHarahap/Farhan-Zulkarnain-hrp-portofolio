"use client";
import { ArrowUp } from "lucide-react";
import type { MouseEvent } from "react";

/**
 * Back to top. A real link to #top (works without JS); with JS it scrolls instantly under reduced
 * motion and smoothly otherwise, then moves focus to the top of the page so keyboard users continue
 * from the header instead of from the footer.
 */
export function BackToTop({ className }: { className?: string }) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
    const target = document.getElementById("top-focus");
    target?.focus({ preventScroll: true });
    history.replaceState(null, "", location.pathname + location.search);
  }
  return (
    <a href="#top" onClick={onClick} className={className}>
      Back to top
      <ArrowUp aria-hidden="true" />
    </a>
  );
}
