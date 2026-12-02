"use client";
import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ServerCollection, type CollectionState } from "@/components/site/ServerCollection";
import { Badge, ChipList } from "@/components/ui/badge";
import { buttonClasses, ExternalMark } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES, inCategory, parseCategory, projectCategories, type CategoryId } from "@/lib/display/categories";
import { displayTags, hasCaseStudy, splitCaseType } from "@/lib/display/projects";
import { getProjectSlug } from "@/lib/portfolio/projects";
import type { Loaded } from "@/lib/server/content";
import { safeHref } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Project } from "@/services/api";
import { BrowserFrame } from "./projects/BrowserFrame";
import { DataDemo } from "./projects/DataDemo";

const LABEL: Record<Exclude<CategoryId, "all">, string> = {
  "full-stack": "Full Stack",
  "data-entry": "Data Entry",
};

/** Case-study projects first (API order), then the rest; the home shows at most six. */
function ordered(projects: Project[]) {
  return [...projects.filter(hasCaseStudy), ...projects.filter((p) => !hasCaseStudy(p))];
}

function ProjectLinks({ project, className }: { project: Project; className?: string }) {
  const live = safeHref(project.demoUrl);
  const repo = safeHref(project.repoUrl);
  if (!live && !repo) return null;
  return (
    <div className={cn("relative z-(--z-raised) flex flex-wrap gap-x-5 gap-y-1", className)}>
      {live && (
        <a href={live} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "link", size: "sm" })}>
          Live site
          <ExternalMark />
        </a>
      )}
      {repo && (
        <a href={repo} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "link", size: "sm" })}>
          Source on GitHub
          <ExternalMark />
        </a>
      )}
    </div>
  );
}

function Categories({ project }: { project: Project }) {
  const cats = projectCategories(project);
  const types = splitCaseType(project.caseType).slice(0, 1);
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Category">
      {cats.map((cat) => (
        <li key={cat}>
          <Badge className={cat === "data-entry" ? "bg-amber-soft" : undefined}>{LABEL[cat]}</Badge>
        </li>
      ))}
      {types.map((type) => (
        <li key={type} className="min-w-0 max-w-full">
          <span title={type} className="inline-flex min-h-(--chip-height) max-w-full items-center font-meta text-meta text-muted">
            <span className="truncate">{type}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Large lead: media 7 columns, story 5 columns (alternates side with `flip`). */
function Feature({ project, flip = false }: { project: Project; flip?: boolean }) {
  const href = `/projects/${getProjectSlug(project)}`;
  return (
    <article data-project className="project-feature group relative grid items-center gap-8 lg:grid-cols-12 lg:gap-12 [&>*]:min-w-0">
      <div className={cn("lg:col-span-7", flip && "lg:order-2")}>
        <div className="project-tilt">
          <BrowserFrame src={project.imageUrl} alt="" url={project.demoUrl} sizes="(min-width: 1280px) 720px, (min-width: 1024px) 56vw, 92vw" />
        </div>
      </div>
      <div className={cn("flex min-w-0 flex-col gap-4 lg:col-span-5", flip && "lg:order-1")}>
        <Categories project={project} />
        <h3 className="font-heading text-headline text-ink text-balance [overflow-wrap:anywhere]">
          <Link href={href} data-card-link className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:decoration-accent">
            {project.title}
          </Link>
        </h3>
        {(project.caseProblem || project.description) && (
          <p className="line-clamp-4 text-copy text-body text-pretty [overflow-wrap:anywhere]">
            {project.caseProblem || project.description}
          </p>
        )}
        <ChipList items={displayTags(project.tags)} max={5} className="relative z-(--z-raised)" />
        <span aria-hidden="true" className="inline-flex items-center gap-1.5 text-small font-medium text-accent [&_svg]:size-(--icon-sm) [&_svg]:transition-transform [&_svg]:duration-(--duration-fast) group-hover:[&_svg]:translate-x-1">
          Read the case study
          <ArrowRight />
        </span>
        <ProjectLinks project={project} />
      </div>
    </article>
  );
}

/** Medium card used in the pair row. */
function Pair({ project, tall = false }: { project: Project; tall?: boolean }) {
  const href = `/projects/${getProjectSlug(project)}`;
  return (
    <article data-project className="group relative flex min-w-0 flex-col gap-4">
      <div className="project-tilt">
        <BrowserFrame
          src={project.imageUrl}
          alt=""
          url={project.demoUrl}
          sizes="(min-width: 1024px) 40vw, 92vw"
          imageClassName={tall ? "aspect-[4/3]" : undefined}
        />
      </div>
      <Categories project={project} />
      <h3 className="font-heading text-title text-ink text-balance [overflow-wrap:anywhere]">
        <Link href={href} data-card-link className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:decoration-accent">
          {project.title}
        </Link>
      </h3>
      {project.description && (
        <p className="line-clamp-2 text-small text-body text-pretty [overflow-wrap:anywhere]">{project.description}</p>
      )}
      <ProjectLinks project={project} />
    </article>
  );
}

/** Compact index rows for the rest. */
function Row({ project }: { project: Project }) {
  const href = `/projects/${getProjectSlug(project)}`;
  const tags = displayTags(project.tags).slice(0, 3);
  return (
    <li data-project className="group relative grid gap-1 border-b border-hairline py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6">
      <h3 className="font-heading text-title text-ink sm:col-span-5 [overflow-wrap:anywhere]">
        <Link href={href} className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:decoration-accent">
          {project.title}
        </Link>
      </h3>
      <p className="font-meta text-meta text-muted sm:col-span-5">{tags.join(" · ")}</p>
      <span aria-hidden="true" className="hidden justify-self-end text-accent sm:col-span-2 sm:inline-flex [&_svg]:size-(--icon-md) [&_svg]:transition-transform [&_svg]:duration-(--duration-fast) group-hover:[&_svg]:translate-x-1">
        <ArrowRight />
      </span>
    </li>
  );
}

function Showcase({ state }: { state: CollectionState<Project> }) {
  const [category, setCategory] = useState<CategoryId>("all");
  // Desk hotspots in the hero (laptop → Full Stack, report → Data Entry) pick a category.
  useEffect(() => {
    const onFilter = (event: Event) => setCategory(parseCategory((event as CustomEvent<string>).detail));
    window.addEventListener("projects:filter", onFilter);
    return () => window.removeEventListener("projects:filter", onFilter);
  }, []);
  const all = useMemo(() => ordered(state.data), [state.data]);
  const visible = useMemo(() => all.filter((p) => inCategory(p, category)).slice(0, 6), [all, category]);
  const counts = useMemo(
    () => Object.fromEntries(CATEGORIES.map((c) => [c.id, all.filter((p) => inCategory(p, c.id)).length])),
    [all],
  );
  const [lead, second, third, ...rest] = visible;

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              disabled={state.loading || !!state.error}
              onClick={() => setCategory(c.id)}
              className={cn(
                "inline-flex min-h-(--hit-area-min) items-center gap-2 rounded-pill border px-4 text-small font-medium transition-colors duration-(--duration-fast) ease-standard",
                "border-(color:--ui-field) text-body hover:text-ink disabled:opacity-50",
                "aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent",
              )}
            >
              {c.label}
              <span className="font-meta text-meta opacity-80">{counts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <p aria-live="polite" className="font-meta text-meta text-muted" data-testid="projects-status">
          {state.loading ? "Loading projects" : state.error ? "" : `Showing ${visible.length} of ${counts[category] ?? 0}`}
        </p>
      </div>

      {state.loading ? (
        <div className="grid gap-8" aria-busy="true" aria-label="Loading projects">
          <Skeleton className="aspect-[16/8] w-full" />
          <div className="grid gap-8 md:grid-cols-2">
            <Skeleton className="aspect-[16/10] w-full" />
            <Skeleton className="aspect-[16/10] w-full" />
          </div>
        </div>
      ) : state.error ? (
        <ErrorState title="Projects couldn't be loaded." description={state.error} onRetry={state.retry} />
      ) : visible.length === 0 ? (
        <EmptyState
          headingLevel="h3"
          icon={<FolderOpen />}
          title={category === "all" ? "Projects are on their way." : `No ${LABEL[category as Exclude<CategoryId, "all">]} projects yet.`}
          description="Check back soon, or get in touch to talk about your project."
          action={
            category !== "all" ? (
              <button type="button" className={buttonClasses({ variant: "secondary" })} onClick={() => setCategory("all")}>
                Show all projects
              </button>
            ) : undefined
          }
        />
      ) : (
        <div key={category} data-filter-swap className="flex flex-col gap-16 lg:gap-24">
          {lead && <Feature project={lead} />}
          {(second || third) && (
            <div className="grid gap-12 md:grid-cols-12 md:gap-10 [&>*]:min-w-0">
              {second && (
                <div className="md:col-span-7">
                  <Pair project={second} />
                </div>
              )}
              {third && (
                <div className="md:col-span-5 md:pt-16">
                  <Pair project={third} tall />
                </div>
              )}
            </div>
          )}
          {rest.length > 0 && (
            <ul className="border-t border-hairline" aria-label="More projects">
              {rest.map((project) => (
                <Row key={project.id} project={project} />
              ))}
            </ul>
          )}
        </div>
      )}
      {category === "data-entry" && !state.loading && !state.error && <DataDemo />}
    </div>
  );
}

/** #projects: real API projects; the full explorer and case studies live on /projects. */
export function ProjectsSection({ initial }: { initial: Loaded<Project> }) {
  return (
    <section id="projects" aria-labelledby="projects-title" className="scroll-mt-(--nav-height) border-t border-hairline py-section">
      <Container size="wide" className="flex flex-col gap-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-reading flex-col gap-4">
            <h2 id="projects-title" data-mask-reveal className="font-heading text-headline text-ink text-balance">
              <span className="mask-line"><span>Selected work, built end to end.</span></span>
            </h2>
            <p data-reveal className="text-copy-lg text-body text-pretty">
              Web applications from interface to database, and the data workflows behind them.
            </p>
          </div>
          <Link href="/projects" className={buttonClasses({ variant: "secondary" })}>
            All projects
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        <ServerCollection<Project> initial={initial} path="/api/portofolios">
          {(state) => <Showcase state={state} />}
        </ServerCollection>
      </Container>
    </section>
  );
}
