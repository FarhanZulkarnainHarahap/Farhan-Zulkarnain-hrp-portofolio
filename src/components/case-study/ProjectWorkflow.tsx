import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import type { CaseStep } from "@/content/case-studies";

/**
 * The product flow as a numbered sequence: a vertical rail on phones, a 2- then 3-column
 * reading order on wider screens (left to right, row by row). Each step's rule draws in.
 */
export function ProjectWorkflow({ steps }: { steps: CaseStep[] }) {
  return (
    <Reveal as="ol" variant="rise" stagger className="case-flow grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
      {steps.map((step, i) => (
        <li key={step.title} className="case-flow__step relative flex gap-4 pb-8 sm:flex-col sm:gap-3 sm:pb-10">
          {/* Phones: number on a vertical rail. Wider: number and an arrow on a top rule. */}
          <div className="flex flex-col items-center sm:flex-row sm:items-center sm:gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-hairline-strong font-meta text-meta text-accent tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            {i < steps.length - 1 && (
              <span aria-hidden="true" className="case-flow__rule mt-2 w-px flex-1 bg-hairline sm:mt-0 sm:h-px sm:w-auto" />
            )}
            {i < steps.length - 1 && (
              <ArrowRight aria-hidden="true" className="hidden size-(--icon-sm) shrink-0 text-muted sm:block" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-1.5 pt-1 sm:pt-0 sm:pr-6">
            <h3 className="font-heading text-title text-ink">{step.title}</h3>
            <p className="text-copy text-body text-pretty md:text-small [overflow-wrap:anywhere]">{step.detail}</p>
          </div>
        </li>
      ))}
    </Reveal>
  );
}
