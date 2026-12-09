"use client";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { SPRING } from "@/lib/motion/config";
import { pauseSmoothScroll, resumeSmoothScroll } from "@/lib/motion/scroll";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { m } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCollection } from "@/hooks/useCollection";
import { buttonClasses } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Document } from "@/services/api";
import { MobileMenu } from "./MobileMenu";
import { cvHref, hireLink, primaryLinks } from "./nav";
import { useActiveSection } from "./useActiveSection";

// The ⌘K palette (±10 KB) is loaded on first use (Fase 12.1): ⌘K / Ctrl+K or the search button.
// Hovering or focusing the button warms the chunk so the first open feels instant.
const loadPalette = () => import("./CommandPalette");
const CommandPalette = dynamic(() => loadPalette().then((m) => m.CommandPalette), { ssr: false });
// Active link: aria-current ("location" for a home section, "page" for a standalone page). The blue
// indicator is one shared-layout element that springs from link to link; hover previews a muted
// line on pointer devices (CSS .nav-link::after).
const navLink =
  "nav-link relative inline-flex min-h-(--hit-area-min) items-center px-3 text-small font-medium text-body transition-colors duration-(--duration-fast) ease-standard hover:text-ink aria-[current]:text-ink";

export function SiteHeader() {
  const pathname = usePathname();
  const active = useActiveSection(pathname);
  const documents = useCollection<Document>("/api/documents");
  const cv = cvHref(documents.data);
  const header = useRef<HTMLElement>(null);
  const [paletteKey, setPaletteKey] = useState(0);
  const [paletteWanted, setPaletteWanted] = useState(false);
  const openWhenReady = useRef(false);
  const palette = useRef<HTMLDialogElement>(null);

  // Scroll-aware background: an attribute toggled by ScrollTrigger (no React state, no listener).
  useGSAP(() => {
    const el = header.current;
    if (!el) return;
    ScrollTrigger.create({
      start: 8,
      // One pixel beyond the reachable range: a trigger is inactive once it reaches its end, and
      // the bar must stay solid at the very bottom of the page too.
      end: () => ScrollTrigger.maxScroll(window) + 1,
      onToggle: (self) => el.toggleAttribute("data-scrolled", self.isActive),
    });
  });

  // ⌘K palette is a modal: the page behind must not smooth-scroll while it is open.
  useEffect(() => {
    const dialog = palette.current;
    if (!dialog || !paletteWanted) return;
    const onClose = () => resumeSmoothScroll();
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, [paletteWanted, paletteKey]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (palette.current?.open) palette.current.close();
        else openPalette();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function openPalette() {
    if (!palette.current) {
      // First use: load the palette, open it as soon as its <dialog> is mounted.
      openWhenReady.current = true;
      setPaletteWanted(true);
      return;
    }
    if (palette.current.open) return;
    setPaletteKey((key) => key + 1);
    palette.current.showModal();
    pauseSmoothScroll();
  }
  const onPaletteReady = useCallback(() => {
    if (!openWhenReady.current || !palette.current || palette.current.open) return;
    openWhenReady.current = false;
    setPaletteKey((key) => key + 1);
    palette.current.showModal();
    pauseSmoothScroll();
  }, []);

  return (
    <header
      ref={header}
      data-site-header
      data-entrance={pathname === "/" ? "hero" : undefined}
      data-over-hero={pathname === "/" ? "" : undefined}
      className={cn(
        "site-scheme sticky top-0 z-(--z-header) border-b border-transparent bg-(--nav-bg) font-body text-body backdrop-blur-(--nav-blur) backdrop-saturate-150",
        "data-scrolled:border-(color:--nav-border)",
      )}
    >
      <div className="mx-auto flex h-(--nav-height) w-full max-w-wide items-center justify-between gap-4 px-gutter">
        <Link
          href="/#home"
          className="group inline-flex min-h-(--hit-area-min) items-center gap-2.5 font-heading text-title text-ink"
          aria-label="Farhan Zulkarnain, home"
        >
          <m.span
            aria-hidden="true"
            whileHover={{ rotate: -8, scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING.press}
            className="brand-mark grid size-8 place-items-center rounded-(--radius-control) border border-hairline-strong font-heading text-small font-semibold text-amber group-hover:border-amber group-hover:bg-amber-soft"
          >
            FZ
          </m.span>
          <span className="hidden sm:inline">Farhan Zulkarnain</span>
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center">
            {primaryLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={navLink}
                  aria-current={
                    active === link.id
                      ? pathname === "/"
                        ? "location"
                        : "page"
                      : undefined
                  }
                >
                  {link.label}
                  {active === link.id && (
                    <m.span layoutId="nav-indicator" transition={SPRING.layout} aria-hidden="true" className="nav-indicator" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          <Tooltip content="Search · ⌘K">
            <button
              type="button"
              onClick={openPalette}
              onPointerEnter={loadPalette}
              onFocus={loadPalette}
              aria-label="Search and navigate"
              aria-keyshortcuts="Meta+K Control+K"
              className="inline-flex min-h-(--hit-area-min) min-w-(--hit-area-min) items-center justify-center gap-2 rounded-pill text-ink transition-colors duration-(--duration-fast) ease-standard hover:bg-(--button-ghost-bg-hover) lg:border lg:border-hairline lg:px-3 [&_svg]:size-(--icon-sm)"
            >
              <Search aria-hidden="true" strokeWidth={1.5} />
              <kbd className="hidden font-meta text-meta text-muted lg:inline">
                ⌘K
              </kbd>
            </button>
          </Tooltip>
          <MagneticButton className="hidden sm:inline-flex" strength={5}>
            <Link href={hireLink.href} className={buttonClasses({ variant: "cta", size: "sm" })}>
              {hireLink.label}
            </Link>
          </MagneticButton>
          <MobileMenu cv={cv} active={active} />
        </div>
      </div>
      {paletteWanted && (
        <CommandPalette dialog={palette} cv={cv} mountKey={paletteKey} onReady={onPaletteReady} />
      )}
      <ScrollProgress />
    </header>
  );
}
