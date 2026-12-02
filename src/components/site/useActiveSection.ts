"use client";
import { useEffect, useState } from "react";
import { primaryLinks, type SectionId } from "./nav";

/**
 * Which home section is "current" for the navigation.
 * - On "/": the last section whose top has passed a line 35% down the viewport (IntersectionObserver
 *   on each section, no scroll listener). The pinned hero counts as Home until About reaches the line.
 * - On a standalone page: the link whose `page` matches the pathname.
 */
export function useActiveSection(pathname: string): SectionId | null {
  const [current, setCurrent] = useState<SectionId | null>(null);
  const onHome = pathname === "/";

  useEffect(() => {
    if (!onHome) return;
    const sections = primaryLinks
      .map((link) => document.getElementById(link.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!sections.length) return;
    const passed = new Set<string>();
    const pick = () => {
      let id: SectionId = "home";
      for (const link of primaryLinks) if (passed.has(link.id)) id = link.id;
      setCurrent(id);
    };
    // A band 1px tall at 35% of the viewport: a section "has passed" once its top is above it.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const above = entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0);
          if (entry.isIntersecting || above) passed.add(entry.target.id);
          else passed.delete(entry.target.id);
        }
        pick();
      },
      { rootMargin: "-35% 0px -65% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [onHome]);

  if (onHome) return current ?? "home";
  const match = primaryLinks.find(
    (link) => link.page !== "/" && (pathname === link.page || pathname.startsWith(`${link.page}/`)),
  );
  return match?.id ?? null;
}
