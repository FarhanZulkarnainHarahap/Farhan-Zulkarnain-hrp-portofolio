"use client";
import { m } from "framer-motion";
import { SPRING } from "@/lib/motion/config";
import { pauseSmoothScroll, resumeSmoothScroll } from "@/lib/motion/scroll";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buttonClasses, ExternalMark } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CV_FALLBACK, hireLink, primaryLinks, type SectionId } from "./nav";

const iconButton =
  "inline-flex size-(--hit-area-min) items-center justify-center rounded-pill text-ink transition-colors duration-(--duration-fast) ease-standard hover:bg-(--button-ghost-bg-hover) [&_svg]:size-(--icon-md)";

/**
 * Full-height sheet built on a modal <dialog>: the rest of the page is inert (focus stays
 * inside), Esc closes it, focus returns to the menu button, and page scroll is locked.
 */
export function MobileMenu({ cv, active }: { cv: string; active: SectionId | null }) {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    pauseSmoothScroll();
    return () => {
      document.documentElement.style.overflow = previous;
      resumeSmoothScroll();
    };
  }, [open]);

  // Close when the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const media = matchMedia("(min-width: 64rem)");
    const onChange = () => media.matches && dialog.current?.close();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className={cn(iconButton, "lg:hidden")}
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <Menu aria-hidden="true" strokeWidth={1.5} />
      </button>
      <dialog
        ref={dialog}
        id="mobile-menu"
        aria-label="Menu"
        onClose={() => setOpen(false)}
        className={cn(
          "site-scheme m-0 h-dvh max-h-none w-full max-w-none bg-(--menu-bg) p-0 text-body",
          // Sheet enters from the top (base, ease-enter) and leaves faster (fast, ease-exit).
          "transition-[opacity,translate,display,overlay] transition-discrete duration-(--duration-fast) ease-exit",
          "-translate-y-2 opacity-0 open:translate-y-0 open:opacity-100 open:duration-(--duration-base) open:ease-enter",
          "starting:open:-translate-y-2 starting:open:opacity-0 motion-reduce:translate-y-0",
          "backdrop:bg-scrim",
        )}
      >
        {/* Safe areas (viewport-fit=cover) and its own scroll in a short landscape viewport. */}
        <div className="flex h-full flex-col overflow-y-auto overscroll-contain px-[max(var(--spacing-gutter),env(safe-area-inset-left,0px))] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
          <div className="flex h-(--nav-height) items-center justify-between">
            <Link
              href="/#home"
              onClick={close}
              className="inline-flex min-h-(--hit-area-min) items-center font-heading text-title text-ink"
            >
              Farhan Zulkarnain
            </Link>
            <button
              type="button"
              className={iconButton}
              aria-label="Close menu"
              onClick={close}
            >
              <X aria-hidden="true" strokeWidth={1.5} />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex flex-1 flex-col pt-8">
            <ul className="flex flex-col">
              {primaryLinks.map((link, index) => (
                // Choreography: links slide in one after another each time the sheet opens.
                <m.li
                  key={link.href}
                  className="border-b border-hairline"
                  initial={false}
                  animate={open ? { opacity: 1, x: 0 } : { opacity: 0, x: -18 }}
                  transition={{ ...SPRING.hover, delay: open ? 0.06 + index * 0.05 : 0 }}
                >
                  <Link
                    href={link.href}
                    autoFocus={index === 0}
                    onClick={close}
                    aria-current={
                      active === link.id
                        ? pathname === "/"
                          ? "location"
                          : "page"
                        : undefined
                    }
                    className={cn(
                      "flex min-h-14 items-center font-heading text-headline text-ink",
                      "aria-[current]:text-accent",
                    )}
                  >
                    {link.label}
                  </Link>
                </m.li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between gap-4">
              {cv === CV_FALLBACK ? (
                <Link
                  href={cv}
                  onClick={close}
                  className="inline-flex min-h-(--hit-area-min) items-center gap-1 text-copy text-ink underline decoration-accent underline-offset-(--link-underline-offset)"
                >
                  CV
                </Link>
              ) : (
                <a
                  href={cv}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-(--hit-area-min) items-center gap-1 text-copy text-ink underline decoration-accent underline-offset-(--link-underline-offset) [&_svg]:size-(--icon-sm)"
                >
                  CV
                  <ExternalMark />
                </a>
              )}
              <Link
                href={hireLink.href}
                onClick={close}
                className={buttonClasses({ variant: "cta" })}
              >
                {hireLink.label}
              </Link>
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
}
