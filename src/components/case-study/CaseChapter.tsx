import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { Container } from "@/components/ui/container";
import { richText, splitLead, type TextBlock } from "@/lib/case-study/text";
import { cn } from "@/lib/utils";

/**
 * A numbered chapter: a hairline rule, the number and title in a narrow column that stays in
 * view on desktop (sticky inside its own chapter), and the content in the wide column.
 */
export function CaseChapter({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="case-chapter pt-section-sm">
      <Container size="wide" className="grid gap-x-8 gap-y-8 lg:grid-cols-12">
        <div className="flex flex-col gap-3 border-t border-hairline pt-6 lg:col-span-3 lg:sticky lg:top-[calc(var(--nav-height)+1.5rem)] lg:self-start">
          <Reveal as="p" variant="slide" className="font-meta text-meta text-accent tabular-nums" aria-hidden="true">
            {String(number).padStart(2, "0")}
          </Reveal>
          <RevealText as="h2" variant="lines" id={`${id}-title`} className="font-heading text-title text-ink text-balance">
            {title}
          </RevealText>
        </div>
        <div className="min-w-0 border-hairline lg:col-span-9 lg:border-t lg:pt-6">{children}</div>
      </Container>
    </section>
  );
}

/**
 * Case text from the API: the first sentence as a statement, the rest as paragraphs, and lines
 * the author typed one per line as a numbered list.
 */
export function CaseText({ text, statement = true }: { text: string; statement?: boolean }) {
  const blocks = richText(text);
  if (!blocks.length) return null;
  const [first, ...rest] = blocks;
  const opening = statement && first.kind === "p" ? splitLead(first.text) : null;
  const body: TextBlock[] = opening
    ? [...(opening.rest ? [{ kind: "p" as const, text: opening.rest }] : []), ...rest]
    : blocks;
  return (
    <div className="flex flex-col gap-8">
      {opening && (
        <RevealText
          as="p"
          variant="lines"
          className={cn(
            "max-w-[44rem] font-heading text-ink text-balance [overflow-wrap:anywhere]",
            opening.lead.length <= 110 ? "text-headline" : "text-title",
          )}
        >
          {opening.lead}
        </RevealText>
      )}
      {body.length > 0 && <TextBlocks blocks={body} />}
    </div>
  );
}

export function TextBlocks({ blocks }: { blocks: TextBlock[] }) {
  return (
    <div className="flex max-w-reading flex-col gap-5">
      {blocks.map((block, i) =>
        block.kind === "p" ? (
          <Reveal key={i} as="p" variant="rise" className="text-copy-lg text-body text-pretty [overflow-wrap:anywhere]">
            {block.text}
          </Reveal>
        ) : (
          <Reveal key={i} as="ol" variant="rise" stagger className="flex flex-col">
            {block.items.map((item, n) => (
              <li
                key={`${item}-${n}`}
                className="flex gap-4 border-t border-hairline py-3 text-copy text-body first:border-t-0 [overflow-wrap:anywhere]"
              >
                <span aria-hidden="true" className="w-6 shrink-0 pt-0.5 font-meta text-meta text-muted tabular-nums">
                  {String(n + 1).padStart(2, "0")}
                </span>
                {item}
              </li>
            ))}
          </Reveal>
        ),
      )}
    </div>
  );
}
