"use client";
import Link from "next/link";
import { m } from "framer-motion";
import { ArrowRight, FolderOpen } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { InteractiveCard } from "@/components/motion/InteractiveCard";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { SectionTransition } from "@/components/motion/SectionTransition";
import { ServerCollection, type CollectionState } from "@/components/site/ServerCollection";
import { Badge, ChipList } from "@/components/ui/badge";
import { buttonClasses, ExternalMark } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORIES, inCategory, parseCategory, projectCategories, type CategoryId } from "@/lib/display/categories";
import { displayTags, hasCaseStudy, splitCaseType } from "@/lib/display/projects";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { motionAllowed, SPRING } from "@/lib/motion/config";
import { navOffset, scrollToTarget } from "@/lib/motion/scroll";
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

const number = (index: number) => String(index + 1).padStart(2, "0");
const anchorId = (project: Project) => `project-${getProjectSlug(project)}`;
/** Stagger slot for the CSS filter swap ([data-filter-swap] [data-project]) and the live-dot phase. */
const slot = (index: number) => ({ "--i": index, "--loop-i": index }) as CSSProperties;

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
    <ul className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Category">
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

/** The one stretched link of a card: its ::after covers the whole lit surface of the card. */
function TitleLink({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${getProjectSlug(project)}`}
      data-card-link
      className="card-title outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:decoration-accent"
    >
      {project.title}
    </Link>
  );
}

function Cta({ project }: { project: Project }) {
  return (
    <span aria-hidden="true" className="card-cta card-arrow inline-flex items-center gap-1.5 text-small font-medium text-accent [&_svg]:size-(--icon-sm)">
      {hasCaseStudy(project) ? "Read the case study" : "View the project"}
      <ArrowRight />
    </span>
  );
}

/**
 * Chapter 01: the lead project, full width of the column. The screenshot opens with the scroll
 * (scrubbed mask) and keeps a slow depth inside its frame; the story follows in two staggered
 * columns. Hover: lift 5 px, ≤1.2° tilt, screenshot zoom + pointer shift, lit surface.
 */
function Lead({ project, index }: { project: Project; index: number }) {
  return (
    <div id={anchorId(project)} data-project data-project-id={project.id} style={slot(index)}>
      <InteractiveCard bleed tilt={1.2} lift={5}>
        <article className="flex flex-col gap-7">
          <BrowserFrame
            src={project.imageUrl}
            alt=""
            url={project.demoUrl}
            sizes="(min-width: 1344px) 960px, (min-width: 1024px) 70vw, 92vw"
            reveal="scrub"
            parallax={5}
          />
          <div className="grid gap-6 md:grid-cols-12 md:gap-8 [&>*]:min-w-0">
            <Reveal variant="rise" stagger className="flex flex-col gap-4 md:col-span-7">
              <div className="flex min-w-0 items-center gap-4">
                <span aria-hidden="true" className="project-number">{number(index)}</span>
                <Categories project={project} />
              </div>
              <h3 className="font-heading text-headline text-ink text-balance [overflow-wrap:anywhere]">
                <TitleLink project={project} />
              </h3>
              {(project.caseProblem || project.description) && (
                <p className="line-clamp-4 text-copy text-body text-pretty [overflow-wrap:anywhere]">
                  {project.caseProblem || project.description}
                </p>
              )}
            </Reveal>
            <Reveal variant="rise" stagger delay={0.12} className="flex flex-col gap-4 md:col-span-5 md:pt-12">
              <ChipList items={displayTags(project.tags)} max={5} className="relative z-(--z-raised)" />
              <Cta project={project} />
              <ProjectLinks project={project} />
            </Reveal>
          </div>
        </article>
      </InteractiveCard>
    </div>
  );
}

/** Chapters 02–03: an asymmetric pair (the second card sits lower and is taller). */
function Pair({ project, index, tall = false }: { project: Project; index: number; tall?: boolean }) {
  return (
    <div id={anchorId(project)} data-project data-project-id={project.id} style={slot(index)}>
      <InteractiveCard bleed>
        <article className="flex min-w-0 flex-col gap-5">
          <BrowserFrame
            src={project.imageUrl}
            alt=""
            url={project.demoUrl}
            sizes="(min-width: 1024px) 40vw, 92vw"
            imageClassName={tall ? "aspect-[4/3]" : undefined}
            reveal="curtain"
            parallax={3}
          />
          <Reveal variant="rise" stagger className="flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="project-number">{number(index)}</span>
              <Categories project={project} />
            </div>
            <h3 className="font-heading text-title text-ink text-balance [overflow-wrap:anywhere]">
              <TitleLink project={project} />
            </h3>
            {project.description && (
              <p className="line-clamp-2 text-copy text-body text-pretty [overflow-wrap:anywhere] sm:text-small">{project.description}</p>
            )}
            <Cta project={project} />
            <ProjectLinks project={project} />
          </Reveal>
        </article>
      </InteractiveCard>
    </div>
  );
}

/** Index rows for the rest: hover slides the title and the arrow, lights the number. */
function Row({ project, index }: { project: Project; index: number }) {
  const tags = displayTags(project.tags).slice(0, 3);
  return (
    <li
      id={anchorId(project)}
      data-project
      data-project-id={project.id}
      style={slot(index)}
      className="project-row group relative grid gap-1 border-b border-hairline py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
    >
      <span aria-hidden="true" className="project-number hidden sm:col-span-1 sm:block">{number(index)}</span>
      <h3 className="project-row__title font-heading text-title text-ink sm:col-span-5 [overflow-wrap:anywhere]">
        <Link href={`/projects/${getProjectSlug(project)}`} className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline focus-visible:decoration-accent">
          {project.title}
        </Link>
      </h3>
      <p className="font-meta text-meta text-muted sm:col-span-4">{tags.join(" · ")}</p>
      <span aria-hidden="true" className="project-row__arrow hidden justify-self-end text-accent sm:col-span-2 sm:inline-flex [&_svg]:size-(--icon-md)">
        <ArrowRight />
      </span>
    </li>
  );
}

/**
 * Sticky project index (desktop): numbered titles of the projects on show. The current one (the
 * project crossing the middle of the viewport) carries a marker that glides between entries
 * (shared layout spring) and a hairline fills as the list is read. Each entry jumps to its
 * project with the smooth scroll; scrolling back up reverses everything naturally.
 */
function ProjectIndex({ projects, current, progress }: { projects: Project[]; current: string | null; progress: RefObject<HTMLSpanElement | null> }) {
  return (
    <nav aria-label="Project index" className="project-index hidden lg:block">
      <p className="font-meta text-label text-muted uppercase">Index</p>
      <ol className="relative mt-3 flex flex-col">
        <span aria-hidden="true" className="project-index__track" />
        <span ref={progress} aria-hidden="true" className="project-index__progress" />
        {projects.map((project, index) => {
          const active = project.id === current;
          return (
            <li key={project.id} className="relative">
              {active && (
                <m.span layoutId="project-index-marker" transition={SPRING.layout} aria-hidden="true" className="project-index__marker" />
              )}
              <a
                href={`#${anchorId(project)}`}
                aria-current={active ? "true" : undefined}
                className="project-index__link flex min-h-(--hit-area-min) min-w-0 items-center gap-3 py-1.5 pl-5 text-small"
              >
                <span className="font-meta text-meta">{number(index)}</span>
                <span className="truncate">{project.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Showcase({ state }: { state: CollectionState<Project> }) {
  const [category, setCategory] = useState<CategoryId>("all");
  const [active, setActive] = useState<string | null>(null);
  const showcase = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);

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
  const visibleKey = visible.map((p) => p.id).join("|");
  const current = visible.some((p) => p.id === active) ? active : (visible[0]?.id ?? null);

  // Index tracking (desktop only): which project crosses the middle of the viewport, plus the
  // reading progress through the list. Rebuilt when the projects on show change. Cards that sit
  // side by side (the pair) cross the line together: the first one in reading order wins, and in
  // the gaps between cards the last current one stays marked.
  useGSAP(
    () => {
      const root = list.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const items = Array.from(root.querySelectorAll<HTMLElement>("[data-project]"));
        const crossing = new Set<HTMLElement>();
        items.forEach((el) =>
          ScrollTrigger.create({
            trigger: el,
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => {
              if (self.isActive) crossing.add(el);
              else crossing.delete(el);
              const first = items.find((item) => crossing.has(item));
              if (first) setActive(first.dataset.projectId ?? null);
            },
          }),
        );
        if (progress.current && motionAllowed())
          gsap.fromTo(
            progress.current,
            { scaleY: 0 },
            { scaleY: 1, ease: "none", scrollTrigger: { trigger: root, start: "top 55%", end: "bottom 55%", scrub: 0.4 } },
          );
      });
      return () => mm.revert();
    },
    { dependencies: [visibleKey], revertOnUpdate: true },
  );

  // Changing the filter from deep inside the list brings the (new, possibly shorter) list back
  // into view instead of leaving the reader below it.
  const choose = (id: CategoryId) => {
    setCategory(id);
    const el = showcase.current;
    if (el && el.getBoundingClientRect().top < 0) void scrollToTarget(el, { offset: -navOffset() - 24 });
  };

  return (
    <div ref={showcase} className="grid gap-10 lg:grid-cols-12 lg:gap-12 [&>*]:min-w-0">
      <div className="flex flex-col gap-8 lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:col-span-3 lg:self-start">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-start">
          <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const pressed = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={pressed}
                  disabled={state.loading || !!state.error}
                  onClick={() => choose(c.id)}
                  className={cn(
                    "filter-pill relative isolate inline-flex min-h-(--hit-area-min) items-center gap-2 rounded-pill border px-4 text-small font-medium transition-colors duration-(--duration-fast) ease-standard",
                    "border-(color:--ui-field) text-body hover:text-ink disabled:opacity-50",
                    "aria-pressed:border-accent aria-pressed:text-on-accent",
                  )}
                >
                  {/* The pressed fill glides from one category to the next (shared layout). */}
                  {pressed && (
                    <m.span layoutId="projects-filter-pill" transition={SPRING.layout} aria-hidden="true" className="absolute inset-0 -z-10 rounded-pill bg-accent" />
                  )}
                  {c.label}
                  <span className="font-meta text-meta opacity-80">{counts[c.id] ?? 0}</span>
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="font-meta text-meta text-muted" data-testid="projects-status">
            {state.loading ? "Loading projects" : state.error ? "" : `Showing ${visible.length} of ${counts[category] ?? 0}`}
          </p>
        </div>
        {!state.loading && !state.error && visible.length > 1 && (
          <ProjectIndex projects={visible} current={current} progress={progress} />
        )}
      </div>

      <div ref={list} className="flex flex-col gap-16 lg:col-span-9">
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
                <button type="button" className={buttonClasses({ variant: "secondary" })} onClick={() => choose("all")}>
                  Show all projects
                </button>
              ) : undefined
            }
          />
        ) : (
          <div key={category} data-filter-swap className="flex flex-col gap-16 lg:gap-24">
            {lead && <Lead project={lead} index={0} />}
            {(second || third) && (
              <div className="grid gap-14 md:grid-cols-12 md:gap-10 [&>*]:min-w-0">
                {second && (
                  <div className="md:col-span-7">
                    <Pair project={second} index={1} />
                  </div>
                )}
                {third && (
                  <div className="md:col-span-5 md:pt-20">
                    <Pair project={third} index={2} tall />
                  </div>
                )}
              </div>
            )}
            {rest.length > 0 && (
              <ul className="border-t border-hairline" aria-label="More projects">
                {rest.map((project, i) => (
                  <Row key={project.id} project={project} index={i + 3} />
                ))}
              </ul>
            )}
          </div>
        )}
        {category === "data-entry" && !state.loading && !state.error && <DataDemo />}
      </div>
    </div>
  );
}

/**
 * #projects (docs/SECTION_ANIMATION_MAP.md → Projects, the second immersive highlight): real API
 * projects as numbered chapters next to a sticky index. The heading rises line by line; each
 * screenshot opens with the scroll and keeps a slow depth; the story staggers in. The full
 * explorer and the case studies live on /projects.
 */
export function ProjectsSection({ initial }: { initial: Loaded<Project> }) {
  return (
    <section id="projects" data-tone="cool" aria-labelledby="projects-title" className="relative pb-section">
      <SectionTransition label="Projects" from="right" />
      <Container size="wide" className="flex flex-col gap-12 pt-14">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-reading flex-col gap-4">
            <RevealText as="h2" variant="float" id="projects-title" className="font-heading text-headline text-ink text-balance">
              Selected work, built end to end.
            </RevealText>
            <Reveal as="p" variant="fade" delay={0.2} className="text-copy-lg text-body text-pretty">
              Web applications from interface to database, and the data workflows behind them.
            </Reveal>
          </div>
          <Reveal variant="fade" delay={0.3}>
            <MagneticButton>
              <Link href="/projects" className={buttonClasses({ variant: "secondary" })}>
                All projects
                <ArrowRight aria-hidden="true" />
              </Link>
            </MagneticButton>
          </Reveal>
        </div>
        <ServerCollection<Project> initial={initial} path="/api/portofolios">
          {(state) => <Showcase state={state} />}
        </ServerCollection>
      </Container>
    </section>
  );
}
