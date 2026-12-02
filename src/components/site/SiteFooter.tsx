import Link from "next/link";
import { ExternalMark } from "@/components/ui/button";
import { profile } from "@/lib/site";
import { BackToTop } from "./BackToTop";
import { pageLinks, primaryLinks } from "./nav";

const footerLink =
  "inline-flex min-h-(--hit-area-min) items-center gap-1 text-small text-body transition-colors duration-(--duration-fast) ease-standard hover:text-ink [&_svg]:size-(--icon-sm) [&_svg]:transition-transform [&_svg]:duration-(--duration-fast) [@media(hover:hover)]:hover:[&_svg]:-translate-y-0.5";

/** Calm closing band (DESIGN.md §5): identity, anchors, deeper pages, professional links. */
export function SiteFooter() {
  return (
    <footer
      data-reveal
      className="site-scheme border-t border-hairline bg-surface font-body text-body"
    >
      <div className="mx-auto flex w-full max-w-wide flex-col gap-12 px-gutter pt-section-sm pb-[calc(var(--spacing-section-sm)*0.6+env(safe-area-inset-bottom,0px))]">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="flex flex-col gap-3 md:col-span-5">
            <Link
              href="/#home"
              className="inline-flex min-h-(--hit-area-min) w-fit items-center font-heading text-headline text-ink"
            >
              Farhan Zulkarnain Harahap
            </Link>
            <p className="max-w-sm text-copy text-body text-pretty">
              Full Stack Web Developer in Medan, Indonesia. Careful with data,
              from the form field to the database row.
            </p>
          </div>
          <nav aria-label="Footer" className="md:col-span-2">
            <p className="mb-2 font-meta text-label text-muted uppercase">Sections</p>
            <ul>
              {primaryLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="md:col-span-2">
            <p className="mb-2 font-meta text-label text-muted uppercase">Pages</p>
            <ul>
              {pageLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-3">
            <p className="mb-2 font-meta text-label text-muted uppercase">Elsewhere</p>
            <ul aria-label="Elsewhere">
              <li>
                <a href={profile.github} target="_blank" rel="noopener noreferrer" className={footerLink}>
                  GitHub
                  <ExternalMark />
                </a>
              </li>
              <li>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={footerLink}>
                  LinkedIn
                  <ExternalMark />
                </a>
              </li>
              <li>
                <a href={`mailto:${profile.email}`} className={footerLink}>
                  Email
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-meta text-meta text-muted">
            © {new Date().getFullYear()} Farhan Zulkarnain Harahap. Built with Next.js.
          </p>
          <BackToTop className={footerLink} />
        </div>
      </div>
    </footer>
  );
}
