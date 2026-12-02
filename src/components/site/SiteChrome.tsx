import type { ReactNode } from "react";
import { MotionController } from "@/components/motion/MotionController";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/**
 * Public page frame: skip link, header, page content, footer. Pages render their own
 * <main id="main-content">. The dashboard has its own (frozen) frame and does not use this.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      {/* .site-frame marks public pages (scrollbar gutter rules in globals.css). */}
      <div id="top" className="site-frame contents">
        {/* Focus target for "Back to top" (BackToTop.tsx): the next Tab lands on the skip link. */}
        <span id="top-focus" tabIndex={-1} className="sr-only">
          Top of page
        </span>
        <a
          href="#main-content"
          className="site-scheme fixed top-[max(0.5rem,env(safe-area-inset-top,0px))] left-[max(0.5rem,env(safe-area-inset-left,0px))] z-(--z-toast) inline-flex min-h-(--hit-area-min) -translate-y-[200%] items-center rounded-pill bg-amber px-4 font-body text-small font-semibold text-on-amber focus-visible:translate-y-0"
        >
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <SiteFooter />
        <MotionController />
      </div>
    </TooltipProvider>
  );
}
