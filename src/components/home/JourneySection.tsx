"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ServerCollection, type CollectionState } from "@/components/site/ServerCollection";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { projectCategories } from "@/lib/display/categories";
import { formatRange } from "@/lib/display/experiences";
import { displayTags } from "@/lib/display/projects";
import { getProjectSlug } from "@/lib/portfolio/projects";
import type { Loaded } from "@/lib/server/content";
import type { Project } from "@/services/api";
import type { Experience } from "@/types/content";

type Entry =
  | { kind: "experience"; date: number; item: Experience }
  | { kind: "project"; date: number; item: Project };

const monthYear = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const time = (value?: string | null) => {
  const t = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(t) ? null : t;
};

/** Oldest first: the journey reads forward. Undated records are left out rather than guessed. */
function entries(experiences: Experience[], projects: Project[]): Entry[] {
  const list: Entry[] = [];
  for (const item of experiences) {
    const date = time(item.startDate);
    if (date !== null) list.push({ kind: "experience", date, item });
  }
  for (const item of projects) {
    const date = time(item.createdAt);
    if (date !== null) list.push({ kind: "project", date, item });
  }
  return list.sort((a, b) => a.date - b.date);
}

function experienceKind(item: Experience) {
  return /intern/i.test(item.title) ? "Work experience · Internship" : "Work experience";
}

function TimelineView({ state, projects }: { state: CollectionState<Experience>; projects: Project[] }) {
  if (state.loading) return <Skeleton className="h-64 w-full" aria-label="Loading journey" />;
  if (state.error)
    return <ErrorState title="The journey couldn't be loaded." description={state.error} onRetry={state.retry} />;
  const list = entries(state.data, projects);
  if (!list.length) return <p className="text-copy text-body">Milestones will appear here soon.</p>;

  return (
    <ol className="journey" data-journey data-testid="journey-list">
      <span className="journey__rail" aria-hidden="true">
        <span className="journey__progress" data-journey-progress />
      </span>
      {list.map((entry) => (
        <li key={`${entry.kind}-${entry.item.id}`} className="journey__item" data-milestone data-kind={entry.kind}>
          <span className="journey__dot" aria-hidden="true" />
          {entry.kind === "experience" ? (
            <article className="flex flex-col gap-2">
              <p className="font-meta text-label text-amber uppercase">{experienceKind(entry.item)}</p>
              <h3 className="font-heading text-title text-ink text-balance">
                {entry.item.title} <span className="text-body">· {entry.item.company}</span>
              </h3>
              <p className="font-meta text-meta text-muted">
                <time dateTime={entry.item.startDate}>{formatRange(entry.item)}</time>
              </p>
              {entry.item.description && (
                <p className="max-w-reading whitespace-pre-line text-small text-body text-pretty">
                  {entry.item.description}
                </p>
              )}
            </article>
          ) : (
            <article className="group relative flex flex-col gap-2">
              <p className="font-meta text-label text-accent uppercase">
                Project · {projectCategories(entry.item).map((c) => (c === "data-entry" ? "Data Entry" : "Full Stack")).join(" + ") || "Web"}
              </p>
              <h3 className="font-heading text-title text-ink text-balance [overflow-wrap:anywhere]">
                <Link href={`/projects/${getProjectSlug(entry.item)}`} className="outline-none after:absolute after:inset-0 after:content-[''] hover:text-accent focus-visible:underline focus-visible:decoration-accent">
                  {entry.item.title}
                </Link>
              </h3>
              <p className="font-meta text-meta text-muted">
                Added to portfolio <time dateTime={new Date(entry.date).toISOString()}>{monthYear.format(new Date(entry.date))}</time>
                {displayTags(entry.item.tags).length > 0 && ` · ${displayTags(entry.item.tags).slice(0, 3).join(", ")}`}
              </p>
            </article>
          )}
        </li>
      ))}
    </ol>
  );
}

/** #journey: verified milestones in normal document flow; the rail fills as you scroll (Phase 10). */
export function JourneySection({ initial, projects }: { initial: Loaded<Experience>; projects: Project[] }) {
  return (
    <section id="journey" aria-labelledby="journey-title" className="scroll-mt-(--nav-height) border-t border-hairline py-section">
      <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex flex-col gap-5 lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:col-span-4 lg:self-start">
          <h2 id="journey-title" data-mask-reveal className="font-heading text-headline text-ink text-balance">
            <span className="mask-line"><span>Journey</span></span>
          </h2>
          <p data-reveal className="text-copy-lg text-body text-pretty">
            From careful data work to full-stack products. Work experience comes with its real dates;
            projects show the month they were added to this portfolio.
          </p>
          <div data-reveal className="flex flex-wrap gap-3">
            <Link href="/journey" className={buttonClasses({ variant: "secondary" })}>
              Full journey
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/about#documents" className={buttonClasses({ variant: "ghost" })}>
              Diploma and certificates
            </Link>
          </div>
        </div>
        <div className="lg:col-span-8">
          <ServerCollection<Experience> initial={initial} path="/api/experiences">
            {(state) => <TimelineView state={state} projects={projects} />}
          </ServerCollection>
        </div>
      </Container>
    </section>
  );
}
