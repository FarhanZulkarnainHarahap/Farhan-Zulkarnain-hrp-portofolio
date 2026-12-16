import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { ProjectImage } from "@/components/projects/ProjectImage";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/container";
import { splitCaseType } from "@/lib/display/projects";
import { getProjectSlug } from "@/lib/portfolio/projects";
import type { Project } from "@/services/api";

type Teaser = Pick<Project, "id" | "title" | "description" | "imageUrl" | "caseType">;

/**
 * "Next project" as a teaser the whole block links to (title, type, one-line description,
 * screenshot), plus a quiet link back to the previous project.
 */
export function NextProject({ next, previous }: { next: Teaser | null; previous: Teaser | null }) {
  if (!next && !previous) return null;
  const type = next ? splitCaseType(next.caseType)[0] : null;
  return (
    <nav aria-label="More projects" className="pt-section-sm">
      <Container size="wide" className="flex flex-col gap-6">
        {next && (
          <Reveal variant="rise">
            <Link
              href={`/projects/${getProjectSlug(next)}`}
              rel="next"
              className="case-next group grid overflow-hidden rounded-(--card-radius) border border-hairline bg-surface transition-colors duration-(--duration-base) ease-standard hover:border-hairline-strong md:grid-cols-12"
            >
              <span className="flex min-w-0 flex-col justify-between gap-8 p-(--card-padding) md:col-span-5 md:py-10 lg:p-10">
                <span className="flex items-center justify-between gap-4 font-meta text-label text-muted uppercase">
                  Next project
                  <span className="case-next__arrow flex size-10 items-center justify-center rounded-full border border-hairline-strong text-ink [&_svg]:size-(--icon-md)">
                    <ArrowUpRight aria-hidden="true" />
                  </span>
                </span>
                <span className="flex flex-col gap-3">
                  {type && <span className="font-meta text-meta text-accent [overflow-wrap:anywhere]">{type}</span>}
                  <span className="related-link__title self-start font-heading text-headline text-ink text-balance [overflow-wrap:anywhere]">
                    {next.title}
                  </span>
                  {next.description && (
                    <span className="line-clamp-2 max-w-[34rem] text-small text-body">{next.description}</span>
                  )}
                </span>
              </span>
              <span className="relative block min-h-48 overflow-hidden border-hairline max-md:border-t md:col-span-7 md:border-l">
                <span className="case-next__media absolute inset-0 block">
                  <ProjectImage
                    src={next.imageUrl}
                    alt=""
                    fallbackLabel="No preview"
                    sizes="(min-width: 768px) 58vw, 100vw"
                    className="h-full w-full rounded-none"
                  />
                </span>
              </span>
            </Link>
          </Reveal>
        )}
        {previous && (
          <Link
            href={`/projects/${getProjectSlug(previous)}`}
            rel="prev"
            className="related-link flex min-h-(--hit-area-min) flex-wrap items-center gap-x-3 gap-y-1 self-start py-2 font-meta text-meta text-muted hover:text-ink [&_svg]:size-(--icon-sm)"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <ArrowLeft aria-hidden="true" />
              Previous project
            </span>
            <span className="related-link__title text-ink [overflow-wrap:anywhere]">{previous.title}</span>
          </Link>
        )}
      </Container>
    </nav>
  );
}
