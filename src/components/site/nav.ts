import type { Document } from "@/services/api";
import { getDocumentSlug } from "@/lib/portfolio/documents";

/**
 * Primary navigation (DESIGN.md §5): anchors into the one-page home, in section order. `page` is
 * the standalone route of the same topic, used to mark the link active on deeper pages.
 */
export const primaryLinks = [
  { href: "/#home", id: "home", label: "Home", page: "/" },
  { href: "/#about", id: "about", label: "About", page: "/about" },
  { href: "/#projects", id: "projects", label: "Projects", page: "/projects" },
  { href: "/#journey", id: "journey", label: "Journey", page: "/journey" },
  { href: "/#contact", id: "contact", label: "Contact", page: "/contact" },
] as const;

export type SectionId = (typeof primaryLinks)[number]["id"];

/** The one amber call to action in the header. */
export const hireLink = { href: "/#contact", label: "Hire Me" } as const;

/** Standalone pages (palette, footer, sitemap order). */
export const pageLinks = [
  { href: "/projects", label: "All projects" },
  { href: "/about", label: "About in depth" },
  { href: "/journey", label: "Full journey" },
  { href: "/contact", label: "Contact page" },
] as const;

export function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export const CV_FALLBACK = "/about#documents";

/** The CV is whichever API document looks like a CV/resume; same rule as before the redesign. */
export function findCv(documents: Document[]) {
  return documents.find((doc) =>
    /cv|resume|curriculum|curiculum/i.test(`${doc.name} ${doc.category}`),
  );
}

export function cvHref(documents: Document[]) {
  const cv = findCv(documents);
  return cv ? `/api/documents/${getDocumentSlug(cv)}/download` : CV_FALLBACK;
}
