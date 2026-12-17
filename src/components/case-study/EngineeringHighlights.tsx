import { Reveal } from "@/components/motion/Reveal";
import type { CaseHighlight } from "@/content/case-studies";

/** Technical work behind the interface: a two-column index of numbered notes. */
export function EngineeringHighlights({ items }: { items: CaseHighlight[] }) {
  return (
    <Reveal as="ol" variant="rise" stagger className="grid gap-x-10 md:grid-cols-2">
      {items.map((item, i) => (
        <li key={item.title} className="flex gap-4 border-t border-hairline py-6">
          <span aria-hidden="true" className="w-7 shrink-0 pt-1 font-meta text-meta text-accent tabular-nums">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h3 className="font-heading text-title text-ink">{item.title}</h3>
            <p className="text-copy text-body text-pretty md:text-small [overflow-wrap:anywhere]">{item.detail}</p>
          </div>
        </li>
      ))}
    </Reveal>
  );
}
