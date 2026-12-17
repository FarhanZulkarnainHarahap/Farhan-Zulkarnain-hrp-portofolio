import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Entrance } from "@/components/motion/Entrance";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { buttonClasses, ExternalMark } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { SizedMedia } from "@/lib/case-study/media";
import { MediaFigure } from "./MediaFigure";

export type HeroFacts = {
  year: number | null;
  role?: string;
  types: string[];
  live: boolean;
  stack: string[];
};

/**
 * Opening of the case study: breadcrumb and case number, an asymmetric title block (title, lead,
 * links) beside a spec sheet, then the cover screenshot at its own ratio.
 */
export function ProjectHero({
  title,
  lead,
  demo,
  repo,
  facts,
  position,
  cover,
}: {
  title: string;
  lead: string | null;
  demo?: string;
  repo?: string;
  facts: HeroFacts;
  position: { index: number; total: number } | null;
  cover: SizedMedia | null;
}) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stackShown = facts.stack.slice(0, 5);
  const specs = [
    facts.year && { term: "Year", value: <span className="tabular-nums">{facts.year}</span> },
    facts.role && { term: "Role", value: facts.role },
    facts.types.length > 0 && { term: "Type", value: facts.types.join(", ") },
    facts.live && {
      term: "Status",
      value: (
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="case-live-dot size-1.5 rounded-full bg-success" />
          Live
        </span>
      ),
    },
    stackShown.length > 0 && {
      term: "Stack",
      value: (
        <>
          {stackShown.join(" · ")}
          {facts.stack.length > stackShown.length && (
            <span className="text-muted"> +{facts.stack.length - stackShown.length}</span>
          )}
        </>
      ),
    },
  ].filter(Boolean) as { term: string; value: React.ReactNode }[];

  return (
    <Entrance as="header" className="pt-section-sm">
      <Container size="wide" className="flex flex-col gap-10 lg:gap-14">
        <div data-intro="eyebrow" className="flex items-center justify-between gap-6">
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-2 font-meta text-meta text-muted">
              <li>
                <Link
                  href="/projects"
                  // 44 px hit area without growing the breadcrumb row (Fase 12.4).
                  className="back-link relative inline-flex items-center gap-1.5 underline-offset-(--link-underline-offset) after:absolute after:inset-x-0 after:top-1/2 after:h-(--hit-area-min) after:-translate-y-1/2 hover:text-ink hover:underline [&_svg]:size-(--icon-sm)"
                >
                  <ArrowLeft aria-hidden="true" />
                  Projects
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="line-clamp-1 text-ink [overflow-wrap:anywhere]">
                {title}
              </li>
            </ol>
          </nav>
          {position && (
            <p className="hidden shrink-0 font-meta text-meta text-muted tabular-nums sm:block">
              Case {pad(position.index)} <span aria-hidden="true">/</span><span className="sr-only">of</span> {pad(position.total)}
            </p>
          )}
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-8">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <p data-intro="eyebrow" className="flex items-center gap-3 font-meta text-label text-accent uppercase">
              <span aria-hidden="true" className="h-px w-8 bg-accent" />
              Case study
            </p>
            <h1 className="font-heading text-display-xl text-ink text-balance [overflow-wrap:anywhere]">{title}</h1>
            {lead && (
              <p data-intro="lead" className="max-w-[40rem] text-copy-lg text-body text-pretty [overflow-wrap:anywhere]">
                {lead}
              </p>
            )}
            {(demo || repo) && (
              <div data-intro="cta" className="flex flex-wrap gap-3 pt-2">
                {demo && (
                  <MagneticButton>
                    <a href={demo} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "primary" })}>
                      Visit live site
                      <ExternalMark />
                    </a>
                  </MagneticButton>
                )}
                {repo && (
                  <a href={repo} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary" })}>
                    View source
                    <ExternalMark />
                  </a>
                )}
              </div>
            )}
          </div>

          {specs.length > 0 && (
            <aside aria-label="Project details" data-intro="status" className="min-w-0 lg:col-span-4 lg:self-end">
              <dl className="grid grid-cols-2 gap-x-6 border-t border-hairline-strong lg:grid-cols-1">
                {specs.map((spec) => (
                  <div
                    key={spec.term}
                    className="flex min-w-0 flex-col gap-1 border-b border-hairline py-3.5 last:col-span-2 lg:last:col-span-1 lg:flex-row lg:gap-6"
                  >
                    <dt className="font-meta text-label text-muted uppercase lg:w-16 lg:shrink-0 lg:pt-0.5">{spec.term}</dt>
                    <dd className="min-w-0 text-small text-ink [overflow-wrap:anywhere]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          )}
        </div>

        {cover && (
          <div
            data-case-media
            data-intro="visual"
            className="mx-auto w-full"
            // A tall cover never fills more than ~80 % of the viewport height.
            style={{ maxWidth: cover.measured ? `max(20rem, calc(80svh * ${cover.ratio.toFixed(4)}))` : undefined }}
          >
            <MediaFigure media={cover} index={0} parallax={3} sizes="(min-width: 1344px) 1344px, 100vw" />
          </div>
        )}
      </Container>
    </Entrance>
  );
}
