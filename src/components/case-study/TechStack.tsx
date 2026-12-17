import { Reveal } from "@/components/motion/Reveal";
import type { StackGroup } from "@/lib/case-study/text";

/**
 * The stack as a spec table: one row per category, technologies inline as text. No icons: stack tags
 * are free text ("Next.js 16", "Vercel AI SDK (Claude, ...)"), so half of them would fall back to the
 * same generic glyph, and the text alone reads cleaner.
 */
export function TechStack({ groups }: { groups: StackGroup[] }) {
  return (
    <Reveal as="dl" variant="rise" stagger className="flex flex-col">
      {groups.map((group) => (
        <div
          key={group.label}
          className="grid gap-2 border-b border-hairline py-4 first:pt-0 sm:grid-cols-[10rem_1fr] sm:gap-6"
        >
          <dt className="font-meta text-label text-muted uppercase sm:pt-1">{group.label}</dt>
          <dd>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {group.items.map((item) => (
                <li key={item} className="min-w-0 text-copy text-ink [overflow-wrap:anywhere]">
                  {item}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </Reveal>
  );
}
