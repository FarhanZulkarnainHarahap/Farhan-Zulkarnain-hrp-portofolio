"use client";
import { ArrowUp } from "lucide-react";
import type { MouseEvent } from "react";
import { scrollToTarget } from "@/lib/motion/scroll";
import { cn } from "@/lib/utils";

/**
 * Back to top. A real link to #top (works without JS). With JS it glides up on the shared smooth
 * scroll (instant under reduced motion; data-scroll="manual" keeps the global anchor handler out of
 * the way) and moves focus to the top of the page at once, so keyboard and screen-reader users
 * continue from the header instead of from the footer. The arrow leads on hover.
 */
export function BackToTop({ className }: { className?: string }) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    document.getElementById("top-focus")?.focus({ preventScroll: true });
    history.replaceState(null, "", location.pathname + location.search);
    void scrollToTarget(0);
  }
  return (
    <a href="#top" data-scroll="manual" onClick={onClick} className={cn("back-to-top", className)}>
      Back to top
      <ArrowUp aria-hidden="true" />
    </a>
  );
}
