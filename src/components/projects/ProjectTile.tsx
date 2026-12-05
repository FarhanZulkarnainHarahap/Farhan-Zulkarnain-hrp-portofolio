import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrowserFrame } from "@/components/home/projects/BrowserFrame";
import { Badge, ChipList } from "@/components/ui/badge";
import { buttonClasses, ExternalMark } from "@/components/ui/button";
import { projectCategories } from "@/lib/display/categories";
import { displayTags, splitCaseType } from "@/lib/display/projects";
import { getProjectSlug } from "@/lib/portfolio/projects";
import { safeHref } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Project } from "@/services/api";
import { ProjectImage } from "./ProjectImage";

export type TileVariant = "feature" | "wide" | "narrow" | "row";

const LABEL = { "full-stack": "Full Stack", "data-entry": "Data Entry" } as const;

/** One stretched link per tile (the title); live/source links and the "+N" toggle sit above it. */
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

/** Project on /projects in one of four editorial sizes (lead, pair, index row). */
export function ProjectTile({ project, variant }: { project: Project; variant: TileVariant }) {
  const tags = displayTags(project.tags);
  const summary = project.caseProblem || project.description;

  if (variant === "row")
    return (
      <article className="group relative grid w-full min-w-0 items-center gap-4 border-t border-hairline py-6 sm:grid-cols-12 sm:gap-6">
        <div className="sm:col-span-3 lg:col-span-2">
          <ProjectImage src={project.imageUrl} alt="" sizes="(min-width: 640px) 200px, 92vw" className="shadow-(--shadow-raised)" />
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:col-span-6 lg:col-span-7">
          <Meta project={project} />
          <h2 className="font-heading text-title text-ink text-balance [overflow-wrap:anywhere] group-hover:text-accent">
            <TitleLink project={project} />
          </h2>
          {project.description && (
            <p className="line-clamp-2 text-small text-body text-pretty [overflow-wrap:anywhere]">{project.description}</p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3 sm:col-span-3 sm:items-end">
          {tags.length > 0 && <ChipList items={tags} max={4} className="relative z-(--z-raised) sm:justify-end" />}
          <span aria-hidden="true" className="hidden text-accent sm:inline-flex [&_svg]:size-(--icon-md) [&_svg]:transition-transform [&_svg]:duration-(--duration-fast) group-hover:[&_svg]:translate-x-1">
            <ArrowRight />
          </span>
        </div>
      </article>
    );

  const feature = variant === "feature";
  return (
    <article className={cn("group relative grid w-full min-w-0 gap-6 [&>*]:min-w-0", feature && "items-center lg:grid-cols-12 lg:gap-12")}>
      <div className={cn(feature && "lg:col-span-7")}>
        <div className="project-tilt">
          <BrowserFrame
            src={project.imageUrl}
            alt=""
            url={project.demoUrl}
            sizes={sizes[variant]}
            imageClassName={variant === "narrow" ? "aspect-[4/3]" : undefined}
          />
        </div>
      </div>
      <div className={cn("flex min-w-0 flex-col gap-4", feature && "lg:col-span-5")}>
        <Meta project={project} />
        <h2 className={cn("font-heading text-ink text-balance [overflow-wrap:anywhere]", feature ? "text-headline" : "text-title")}>
          <TitleLink project={project} />
        </h2>
        {summary && (
          <p className={cn("text-body text-pretty [overflow-wrap:anywhere]", feature ? "line-clamp-4 text-copy" : "line-clamp-3 text-small")}>
            {summary}
          </p>
        )}
        {tags.length > 0 && <ChipList items={tags} max={4} className="relative z-(--z-raised)" />}
        <span aria-hidden="true" className="inline-flex items-center gap-1.5 text-small font-medium text-accent [&_svg]:size-(--icon-sm) [&_svg]:transition-transform [&_svg]:duration-(--duration-fast) group-hover:[&_svg]:translate-x-1">
          Read the case study
          <ArrowRight />
        </span>
        <Links project={project} />
      </div>
    </article>
  );
}
