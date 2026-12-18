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
    // On every crossing, re-measure all sections instead of keeping a set of "passed" ones: a jump
    // (Home key, Back to top) moves sections from above the line to below it without ever touching
    // the line, so those sections would get no entry of their own and stay "passed".
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let id: SectionId = "home";
      for (const section of sections)
        if (section.getBoundingClientRect().top <= line) id = section.id as SectionId;
      setCurrent(id);
    };
    // A band 1px tall at 35% of the viewport: whenever any section enters or leaves it, re-pick.
    const observer = new IntersectionObserver(pick, { rootMargin: "-35% 0px -65% 0px", threshold: 0 });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [onHome]);

  if (onHome) return current ?? "home";
  const match = primaryLinks.find(
    (link) => link.page !== "/" && (pathname === link.page || pathname.startsWith(`${link.page}/`)),
  );
  return match?.id ?? null;
}
