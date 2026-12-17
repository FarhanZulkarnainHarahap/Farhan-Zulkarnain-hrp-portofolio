"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Briefcase } from "lucide-react";
import {
  ServerCollection,
  type CollectionState,
} from "@/components/site/ServerCollection";
import { Chip } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { descriptionBlocks, formatRange, sortExperiences } from "@/lib/display/experiences";
import { displayTags } from "@/lib/display/projects";
import type { Loaded } from "@/lib/server/content";
import type { Experience } from "@/types/content";
import { useJourneyRail } from "@/hooks/useJourneyRail";

function TimelineView({ state, aside }: { state: CollectionState<Experience>; aside?: ReactNode }) {
  const entries = sortExperiences(state.data);
  const rail = useJourneyRail<HTMLOListElement>(state.loading || state.error ? "" : entries.map((item) => item.id).join("|"));
  return (
    <section aria-label="Timeline" className="pb-section">
      <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        {aside && (
          <div className="max-lg:contents flex flex-col gap-8 lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:col-span-4 lg:self-start">
            {aside}
          </div>
        )}
        <div className={aside ? "lg:col-span-8" : "lg:col-span-12"}>
        {state.loading ? (
          <div
            className="flex flex-col gap-6"
            aria-busy="true"
            aria-label="Loading experience"
          >
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        ) : state.error ? (
          <ErrorState
            title="Experience couldn't be loaded."
            description={state.error}
            onRetry={state.retry}
          />
        ) : entries.length === 0 ? (
          <EmptyState
            headingLevel="h2"
            icon={<Briefcase />}
            title="Experience entries are on their way."
            description="In the meantime, the projects show what I've been building."
            action={
              <Link
                href="/projects"
                className={buttonClasses({ variant: "secondary" })}
              >
                Browse projects
                <ArrowRight aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          // Same rail as the home Journey (hooks/useJourneyRail → lib/motion/timelines.ts).
          <ol ref={rail} data-journey className="journey">
            <span className="journey__rail" aria-hidden="true">
              <span className="journey__progress" data-journey-progress />
              <span className="journey__tip" data-journey-tip />
            </span>
            {entries.map((item) => {
              const stack = displayTags(item.technologies);
              return (
                <li
                  key={item.id}
                  data-milestone
                  data-kind="experience"
                  className="journey__item grid gap-3 pb-4 md:grid-cols-12 md:gap-8"
                >
                  <span className="journey__dot" aria-hidden="true" />
                  <div className="flex flex-col gap-1 md:col-span-3">
                    <p className="journey__date font-meta text-meta text-muted tabular-nums">
                      {formatRange(item)}
                    </p>
                    {item.current && (
                      <p className="flex items-center gap-2 font-meta text-meta text-ink">
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-pill bg-success"
                        />
                        Current role
                      </p>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col gap-3 md:col-span-9">
                    <div className="flex flex-col gap-1">
                      <h2 className="font-heading text-headline text-ink [overflow-wrap:anywhere]">
                        {item.title}
                      </h2>
                      <p className="text-copy text-body">
                        {[item.company, item.location]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {descriptionBlocks(item.description).map((block, i) =>
                      block.kind === "list" ? (
                        <ul key={i} className="flex max-w-reading flex-col gap-2">
                          {block.items.map((line, j) => (
                            <li key={j} className="flex gap-3 text-copy text-body text-pretty [overflow-wrap:anywhere]">
                              <span aria-hidden="true" className="mt-[0.7em] size-1.5 shrink-0 rounded-pill bg-accent" />
                              <span className="min-w-0">{line}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p key={i} className="max-w-reading text-copy text-body text-pretty whitespace-pre-line [overflow-wrap:anywhere]">
                          {block.text}
                        </p>
                      ),
                    )}
                    {stack.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <p className="font-meta text-label text-muted uppercase">
                          Stack
                        </p>
                        <ul className="flex flex-wrap gap-2">
                          {stack.map((name) => (
                            <li key={name}>
                              <Chip>{name}</Chip>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        </div>
      </Container>
    </section>
  );
}

export function Timeline({ initial, aside }: { initial: Loaded<Experience>; aside?: ReactNode }) {
  return (
    <ServerCollection initial={initial} path="/api/experiences">
      {(state) => <TimelineView state={state} aside={aside} />}
    </ServerCollection>
  );
}
