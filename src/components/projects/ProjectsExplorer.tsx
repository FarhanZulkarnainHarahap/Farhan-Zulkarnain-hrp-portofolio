"use client";
import { m } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Search, X } from "lucide-react";
import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ServerCollection,
  type CollectionState,
} from "@/components/site/ServerCollection";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input, Label } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  EMPTY_FILTERS,
  filterOptions,
  filterProjects,
  type ProjectFilters,
} from "@/lib/display/projects";
import type { Loaded } from "@/lib/server/content";
import type { Flip } from "gsap/Flip";
import type * as FlipModule from "./flip";
import { cn } from "@/lib/utils";
import type { Project } from "@/services/api";
import { CATEGORIES, inCategory, parseCategory, type CategoryId } from "@/lib/display/categories";
import { DataDemo } from "@/components/home/projects/DataDemo";
import { EASE, SPRING } from "@/lib/motion/config";
import { ProjectTile, type TileVariant } from "./ProjectTile";

const selectClass =
  "h-(--field-height) w-full appearance-none rounded-(--field-radius) border border-(color:--field-border) bg-(--field-bg) px-3.5 pr-9 font-body text-copy text-(color:--field-text) " +
  "transition-colors duration-(--duration-fast) ease-standard focus-visible:border-(color:--field-border-focus)";

function toQuery(filters: ProjectFilters, category: CategoryId) {
  const params = new URLSearchParams();
  if (category !== "all") params.set("category", category);
  if (filters.type) params.set("type", filters.type);
  if (filters.stack) params.set("stack", filters.stack);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Editorial rhythm: a lead feature, an asymmetric pair, then index rows (DESIGN.md §4). */
function variantFor(index: number, total: number): TileVariant {
  if (total >= 3 && index === 0) return "feature";
  if (total >= 3 && (index === 1 || index === 2)) return index === 1 ? "wide" : "narrow";
  return "row";
}

function ExplorerView({
  state,
  initialFilters,
  initialCategory,
}: {
  state: CollectionState<Project>;
  initialFilters: ProjectFilters;
  initialCategory: CategoryId;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const ids = { type: useId(), stack: useId(), q: useId() };
  const [filters, setFilters] = useState<ProjectFilters>(initialFilters);
  const [category, setCategory] = useState<CategoryId>(initialCategory);
  const options = useMemo(() => filterOptions(state.data), [state.data]);
  const results = useMemo(
    () => filterProjects(state.data, filters).filter((p) => inCategory(p, category)),
    [state.data, filters, category],
  );
  const counts = useMemo(
    () => Object.fromEntries(CATEGORIES.map((c) => [c.id, state.data.filter((p) => inCategory(p, c.id)).length])),
    [state.data],
  );
  const active = Boolean(filters.type || filters.stack || filters.q.trim() || category !== "all");

  // Keep the URL in sync (shareable, back button friendly) without scrolling or re-fetching.
  useEffect(() => {
    const next = `${pathname}${toQuery(filters, category)}`;
    if (next !== `${window.location.pathname}${window.location.search}`)
      router.replace(next, { scroll: false });
  }, [filters, category, pathname, router]);

  // Flip: remember where the cards are just before the filter changes, then animate them to their
  // new places after render. Interruptible: a new change kills the running animation. The Flip
  // plugin is loaded the first time the visitor reaches the filters (not in the first load); a
  // change made before the module arrived simply is not animated.
  const gridRef = useRef<HTMLUListElement>(null);
  const flip = useRef<typeof FlipModule | null>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const flipTween = useRef<gsap.core.Timeline | null>(null);
  const loadFlip = () => {
    if (!flip.current)
      import("./flip").then((module) => {
        flip.current = module;
      });
  };
  const capture = () => {
    const m = flip.current;
    if (m && gridRef.current && m.prefersMotion())
      flipState.current = m.Flip.getState(
        gridRef.current.querySelectorAll("[data-flip-id]"),
      );
  };
  const resultsKey = results.map((project) => project.id).join("|");
  useEffect(() => {
    const m = flip.current;
    const state = flipState.current;
    flipState.current = null;
    const grid = gridRef.current;
    if (!m || !state || !grid) return;
    const { Flip, gsap, tokens } = m;
    flipTween.current?.kill();
    const t = tokens();
    flipTween.current = Flip.from(state, {
        targets: grid.querySelectorAll("[data-flip-id]"),
        duration: t.slow,
        ease: EASE.standard,
      onEnter: (entering) =>
        gsap.fromTo(
          entering,
          { opacity: 0, scale: 0.98 },
          { opacity: 1, scale: 1, duration: t.slow, ease: EASE.enter },
        ),
    });
  }, [resultsKey]);
  useEffect(() => () => void flipTween.current?.kill(), []);

  const update = (patch: Partial<ProjectFilters>) => {
    capture();
    setFilters((current) => ({ ...current, ...patch }));
  };
  const clear = () => {
    capture();
    setFilters(EMPTY_FILTERS);
    setCategory("all");
  };
  const pickCategory = (id: CategoryId) => {
    capture();
    setCategory(id);
  };

  if (state.loading)
    return (
      <div
        className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
        aria-busy="true"
        aria-label="Loading projects"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5] w-full" />
        ))}
      </div>
    );
  if (state.error)
    return (
      <ErrorState
        title="Projects couldn't be loaded."
        description={state.error}
        onRetry={state.retry}
      />
    );
  if (state.data.length === 0)
    return (
      <EmptyState
        headingLevel="h2"
        title="Projects will appear here soon."
        description="New work is being written up as case studies."
      />
    );

  return (
    <div className="flex flex-col gap-8">
      <div role="group" aria-label="Category" className="flex flex-wrap gap-2" onPointerEnter={loadFlip} onFocusCapture={loadFlip}>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={category === c.id}
            onClick={() => pickCategory(c.id)}
            className={cn(
              "filter-pill relative isolate inline-flex min-h-(--hit-area-min) items-center gap-2 rounded-pill border px-5 text-small font-medium duration-(--duration-fast) ease-standard",
              "border-(color:--ui-field) text-body hover:text-ink aria-pressed:border-accent aria-pressed:text-on-accent",
            )}
          >
            {/* The pressed fill glides between categories (shared layout spring). */}
            {category === c.id && (
              <m.span layoutId="explorer-category" transition={SPRING.layout} aria-hidden="true" className="absolute inset-0 -z-10 rounded-pill bg-accent" />
            )}
            {c.label}
            <span className="font-meta text-meta opacity-80">{counts[c.id] ?? 0}</span>
          </button>
        ))}
      </div>
      <form
        role="search"
        aria-label="Filter projects"
        onSubmit={(event) => event.preventDefault()}
        onPointerEnter={loadFlip}
        onFocusCapture={loadFlip}
        onTouchStart={loadFlip}
        className="grid gap-4 rounded-(--card-radius) border border-hairline bg-surface p-4 md:grid-cols-12 md:items-end"
      >
        <div className="flex flex-col gap-2 md:col-span-5">
          <Label htmlFor={ids.q}>Search by title</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-(--icon-sm) -translate-y-1/2 text-muted"
            />
            <Input
              id={ids.q}
              type="search"
              value={filters.q}
              placeholder="e.g. Kasirku"
              autoComplete="off"
              className="pl-10"
              onChange={(event) => update({ q: event.target.value })}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 md:col-span-3">
          <Label htmlFor={ids.type}>Type</Label>
          <div className="relative">
            <select
              id={ids.type}
              className={selectClass}
              value={filters.type}
              onChange={(event) => update({ type: event.target.value })}
            >
              <option value="">All types</option>
              {options.types.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 size-(--icon-sm) -translate-y-1/2 text-muted"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 md:col-span-3">
          <Label htmlFor={ids.stack}>Stack</Label>
          <div className="relative">
            <select
              id={ids.stack}
              className={selectClass}
              value={filters.stack}
              onChange={(event) => update({ stack: event.target.value })}
            >
              <option value="">All technologies</option>
              {options.stacks.map((stack) => (
                <option key={stack} value={stack}>
                  {stack}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 size-(--icon-sm) -translate-y-1/2 text-muted"
            />
          </div>
        </div>
        {/* Phones: no empty row while there is nothing to clear; from md the slot stays reserved. */}
        <div className={cn("md:col-span-1", !active && "max-md:hidden")}>
          <Button
            variant="ghost"
            className={cn("w-full", !active && "invisible")}
            onClick={clear}
            aria-hidden={!active}
            tabIndex={active ? 0 : -1}
            icon={<X aria-hidden="true" />}
          >
            Clear
          </Button>
        </div>
      </form>

      <p
        role="status"
        aria-live="polite"
        className="font-meta text-meta text-muted"
      >
        Showing {results.length} of {state.data.length} projects
      </p>

      {results.length === 0 ? (
        <EmptyState
          headingLevel="h2"
          title="No projects match these filters."
          action={
            <Button variant="secondary" onClick={clear}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <ul ref={gridRef} className="grid grid-cols-1 gap-x-10 md:grid-cols-12">
          {results.map((project, index) => {
            const variant = variantFor(index, results.length);
            return (
              <li
                key={project.id}
                data-flip-id={project.id}
                data-variant={variant}
                style={{ "--loop-i": index } as CSSProperties}
                className={cn(
                  "flex min-w-0",
                  variant === "feature" && "mb-16 md:col-span-12 lg:mb-24",
                  variant === "wide" && "mb-14 md:col-span-7 lg:mb-24",
                  variant === "narrow" && "mb-14 md:col-span-5 md:pt-20 lg:mb-24",
                  variant === "row" && "md:col-span-12",
                )}
              >
                <ProjectTile project={project} variant={variant} />
              </li>
            );
          })}
        </ul>
      )}
      {category === "data-entry" && <DataDemo />}
    </div>
  );
}

/** All projects with category / type / stack / title filters synced to ?category=&type=&stack=&q=. */
export function ProjectsExplorer({
  initial,
  initialFilters,
  initialCategory = "all",
}: {
  initial: Loaded<Project>;
  initialFilters: ProjectFilters;
  initialCategory?: string;
}) {
  return (
    <section aria-label="All projects" className="pb-section">
      <Container size="wide">
        <ServerCollection initial={initial} path="/api/portofolios">
          {(state) => (
            <ExplorerView state={state} initialFilters={initialFilters} initialCategory={parseCategory(initialCategory)} />
          )}
        </ServerCollection>
      </Container>
    </section>
  );
}
