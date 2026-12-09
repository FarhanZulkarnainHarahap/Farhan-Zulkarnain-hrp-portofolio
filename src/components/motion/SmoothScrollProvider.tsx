"use client";
/**
 * Global smooth scroll (Lenis on GSAP's ticker, lib/motion/scroll.ts) and everything that must
 * stay correct around it:
 *  - Same-page anchors ("#id" and "/#id" on the current path) scroll smoothly, push a history
 *    entry (back/forward keep working natively) and move focus to the target for keyboard and
 *    screen-reader users. The skip link jumps instantly. Cross-page anchors are left to Next.
 *  - ScrollTrigger re-measures after route changes, web-font loading and any body resize
 *    (images, retried data), so scroll-linked effects never use stale positions.
 *  - Under reduced motion Lenis is never created: native scrolling, instant anchors.
 */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { createSmoothScroll, destroySmoothScroll, getLenis, scrollToTarget } from "@/lib/motion/scroll";

/**
 * Where a native jump would land the target: below the root's scroll-padding-top (the sticky
 * header, globals.css) plus the target's own scroll-margin-top. Smooth anchors land at exactly the
 * same place as the browser's fragment scroll on load and the router's scroll after a navigation.
 */
function anchorOffset(el: Element) {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return -(padding + margin);
}

function focusTarget(el: HTMLElement) {
  if (!el.matches("a[href], button, input, select, textarea, [tabindex]")) {
    el.setAttribute("tabindex", "-1");
    el.setAttribute("data-anchor-target", "");
  }
  el.focus({ preventScroll: true });
}

export function SmoothScrollProvider() {
  const pathname = usePathname();

  useEffect(() => {
    createSmoothScroll();

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.dataset.scroll === "manual") return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;
      const id = decodeURIComponent(url.hash.slice(1));
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      const skip = id === "main-content";
      if (window.location.hash !== url.hash) window.history.pushState(null, "", url.hash);
      // Focus follows only a scroll that arrived: if the visitor took over mid-glide (a key, a
      // click, the wheel), their own input decides where focus goes.
      const go = () =>
        void scrollToTarget(target, { offset: skip ? 0 : anchorOffset(target), immediate: skip }).then(
          (arrived) => arrived && focusTarget(target),
        );
      // A link inside an open modal (mobile menu): scroll once the dialog has closed and the page
      // is scrollable again (smooth scrolling is paused while a modal is open).
      const modal = link.closest("dialog");
      if (modal?.open) modal.addEventListener("close", () => requestAnimationFrame(go), { once: true });
      else go();
    };
    // Capture phase: runs before Next's <Link> handler, which then sees defaultPrevented.
    document.addEventListener("click", onClick, true);

    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    void document.fonts?.ready.then(refresh);
    const resize = new ResizeObserver(refresh);
    resize.observe(document.body);

    return () => {
      document.removeEventListener("click", onClick, true);
      resize.disconnect();
      window.clearTimeout(timer);
      destroySmoothScroll();
    };
  }, []);

  // New route: Lenis forgets any in-flight inertia, triggers re-measure after the new layout.
  useEffect(() => {
    const lenis = getLenis();
    lenis?.resize();
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
