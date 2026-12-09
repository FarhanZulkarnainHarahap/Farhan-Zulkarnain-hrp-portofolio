import Link from "next/link";
import { AmbientMotion } from "@/components/motion/AmbientMotion";
import { Reveal } from "@/components/motion/Reveal";
import { ExternalMark } from "@/components/ui/button";
import { GitHubMark, LinkedInMark } from "@/components/ui/social-icons";
import { profile } from "@/lib/site";
import { BackToTop } from "./BackToTop";
import { pageLinks, primaryLinks } from "./nav";

const footerLink =
  "footer-link inline-flex min-h-(--hit-area-min) items-center gap-1.5 text-small text-body transition-colors duration-(--duration-fast) ease-standard hover:text-ink [&_svg]:size-(--icon-sm)";

/**
 * Calm closing band (DESIGN.md §5; docs/SECTION_ANIMATION_MAP.md → Footer, intensity 25 %): the
 * top hairline draws across once and a faint light travels along it; the columns settle in one
 * after another; links underline from the left, social marks turn, the back-to-top arrow leads.
 * The band fades in from the page (no hard edge), so the ambient light carries through.
 */
export function SiteFooter() {
  return (
    <footer className="site-footer site-scheme relative font-body text-body">
      <Reveal variant="draw" aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-hairline-strong" />
      <AmbientMotion variant="beam" className="inset-x-0 top-0 h-px" />
      <div className="mx-auto flex w-full max-w-wide flex-col gap-12 px-gutter pt-section-sm pb-[calc(var(--spacing-section-sm)*0.6+env(safe-area-inset-bottom,0px))]">
        <Reveal variant="fade" stagger className="grid gap-10 md:grid-cols-12">
          <div className="flex flex-col gap-3 md:col-span-5">
            <Link
              href="/#home"
              className="inline-flex min-h-(--hit-area-min) w-fit items-center font-heading text-headline text-ink"
            >
              Farhan Zulkarnain Harahap
            </Link>
            <p className="max-w-sm text-copy text-body text-pretty">
              Full-Stack Developer & Data Entry Specialist in Medan, Indonesia. Careful with data,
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
                <a href={profile.github} target="_blank" rel="noopener noreferrer" className={`${footerLink} social-link`}>
                  <GitHubMark className="social-icon" />
                  GitHub
                  <ExternalMark />
                </a>
              </li>
              <li>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={`${footerLink} social-link`}>
                  <LinkedInMark className="social-icon" />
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
        </Reveal>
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
