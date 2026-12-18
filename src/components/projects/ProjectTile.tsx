import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrowserFrame } from "@/components/home/projects/BrowserFrame";
import { InteractiveCard } from "@/components/motion/InteractiveCard";
import { Reveal } from "@/components/motion/Reveal";
import { Badge, ChipList } from "@/components/ui/badge";
import { buttonClasses, ExternalMark } from "@/components/ui/button";
import { projectCategories } from "@/lib/display/categories";
import { displayTags, hasCaseStudy, splitCaseType } from "@/lib/display/projects";
import { getProjectSlug } from "@/lib/portfolio/projects";
import { safeHref } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Project } from "@/services/api";
import { ProjectImage } from "./ProjectImage";

export type TileVariant = "feature" | "wide" | "narrow" | "row";

const LABEL = { "full-stack": "Full Stack", "data-entry": "Data Entry" } as const;

/**
 * One stretched link per tile (the title): its ::after covers the whole lit card surface (the
 * nearest positioned ancestor is the card body); live/source links and the "+N" toggle sit above it.
 */
function TitleLink({ project, className }: { project: Project; className?: string }) {
  return (
    <Link
      href={`/projects/${getProjectSlug(project)}`}
      data-card-link
      className={cn("outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:decoration-accent", className)}
    >
      {project.title}
    </Link>
  );
}

function Meta({ project }: { project: Project }) {
  const types = splitCaseType(project.caseType);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {projectCategories(project).map((cat) => (
        <Badge key={cat} className={cat === "data-entry" ? "bg-amber-soft" : undefined}>
          {LABEL[cat]}
        </Badge>
      ))}
      {types.length > 0 && (
        <ul aria-label="Project type" className="flex min-w-0 max-w-full">
          {/* One line here; the full value is in the tooltip and on the case study. */}
          <li className="min-w-0 max-w-full">
            <span title={types[0]} className="block truncate font-meta text-meta text-muted">
              {types[0]}
            </span>
          </li>
        </ul>
      )}
    </div>
  );
}

function Links({ project }: { project: Project }) {
  const live = safeHref(project.demoUrl);
  const repo = safeHref(project.repoUrl);
  if (!live && !repo) return null;
  return (
    <div className="relative z-(--z-raised) flex flex-wrap gap-x-5">
      {live && (
        <a href={live} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "link", size: "sm" })}>
          Live site
          <ExternalMark />
        </a>
      )}
      {repo && (
        <a href={repo} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "link", size: "sm" })}>
          Source
          <ExternalMark />
        </a>
      )}
    </div>
  );
}

const sizes = {
  feature: "(min-width: 1280px) 760px, (min-width: 1024px) 58vw, 92vw",
  wide: "(min-width: 1024px) 46vw, 92vw",
  narrow: "(min-width: 1024px) 32vw, 92vw",
};

/**
 * Project on /projects in one of four editorial sizes (lead, pair, index row). Same motion language
 * as the home chapters: lead and pairs are interactive cards (lift, ≤2.5° tilt, screenshot zoom and
 * pointer shift, lit surface) whose screenshot opens as it scrolls in and whose story staggers in;
 * index rows get the row wash, title slide and leading arrow.
 */
export function ProjectTile({ project, variant }: { project: Project; variant: TileVariant }) {
  const tags = displayTags(project.tags);
  const summary = project.caseProblem || project.description;

  if (variant === "row")
    return (
      <article className="project-row group relative grid w-full min-w-0 items-center gap-4 border-t border-hairline py-6 sm:grid-cols-12 sm:gap-6">
        <div className="overflow-hidden rounded-(--media-radius) shadow-(--shadow-raised) sm:col-span-3 lg:col-span-2">
          <div className="card-media">
            <ProjectImage src={project.imageUrl} alt="" sizes="(min-width: 640px) 200px, 92vw" className="rounded-none" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:col-span-6 lg:col-span-7">
          <Meta project={project} />
          <h2 className="project-row__title font-heading text-title text-ink text-balance [overflow-wrap:anywhere]">
            <TitleLink project={project} />
          </h2>
          {project.description && (
            <p className="line-clamp-2 text-copy text-body text-pretty [overflow-wrap:anywhere] sm:text-small">{project.description}</p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3 sm:col-span-3 sm:items-end">
          {tags.length > 0 && <ChipList items={tags} max={4} className="relative z-(--z-raised) sm:justify-end" />}
          <span aria-hidden="true" className="project-row__arrow hidden text-accent sm:inline-flex [&_svg]:size-(--icon-md)">
            <ArrowRight />
          </span>
        </div>
      </article>
    );

  const feature = variant === "feature";
  return (
    <InteractiveCard bleed tilt={feature ? 1.2 : undefined} lift={feature ? 5 : undefined} className="w-full min-w-0">
      <article className={cn("grid w-full min-w-0 gap-6 [&>*]:min-w-0", feature && "items-center lg:grid-cols-12 lg:gap-12")}>
        <div className={cn(feature && "lg:col-span-7")}>
          <BrowserFrame
            src={project.imageUrl}
            alt=""
            url={project.demoUrl}
            sizes={sizes[variant]}
            imageClassName={variant === "narrow" ? "aspect-[4/3]" : undefined}
            reveal={feature ? "frame" : "curtain"}
            parallax={feature ? 4 : 0}
          />
        </div>
        <Reveal variant="rise" stagger className={cn("flex min-w-0 flex-col gap-4", feature && "lg:col-span-5")}>
          <Meta project={project} />
          <h2 className={cn("font-heading text-ink text-balance [overflow-wrap:anywhere]", feature ? "text-headline" : "text-title")}>
            <TitleLink project={project} className="card-title" />
          </h2>
          {summary && (
            <p className={cn("text-body text-pretty [overflow-wrap:anywhere]", feature ? "line-clamp-4 text-copy" : "line-clamp-3 text-copy sm:text-small")}>
              {summary}
            </p>
          )}
          {tags.length > 0 && <ChipList items={tags} max={4} className="relative z-(--z-raised)" />}
          <span aria-hidden="true" className="card-cta card-arrow inline-flex items-center gap-1.5 text-small font-medium text-accent [&_svg]:size-(--icon-sm)">
            {hasCaseStudy(project) ? "Read the case study" : "View the project"}
            <ArrowRight />
          </span>
          <Links project={project} />
        </Reveal>
      </article>
    </InteractiveCard>
  );
}
