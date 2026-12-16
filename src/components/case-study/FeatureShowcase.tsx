import { Reveal } from "@/components/motion/Reveal";
import type { FeatureGroup } from "@/lib/case-study/text";
import { featureIcon } from "./feature-icon";

/**
 * Every feature, visible (no "show all"), in two weights:
 * - grouped features (the author used headings): one block per group, icon + title + items;
 * - a flat list: the first four as lead features with an icon, the rest as a compact index.
 */
export function FeatureShowcase({ groups }: { groups: FeatureGroup[] }) {
  const titled = groups.some((group) => group.title);
  if (titled) {
    return (
      <Reveal variant="rise" stagger className="grid gap-x-8 gap-y-10 md:grid-cols-2 2xl:grid-cols-3">
        {groups.map((group, g) => {
          const title = group.title ?? "General";
          const Icon = featureIcon(title);
          return (
            <section key={`${title}-${g}`} aria-label={title} className="flex min-w-0 flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-(--radius-control) border border-hairline bg-surface text-accent [&_svg]:size-(--icon-sm)">
                  <Icon aria-hidden="true" strokeWidth={1.75} />
                </span>
                <h3 className="min-w-0 flex-1 font-heading text-copy-lg font-medium text-ink [overflow-wrap:anywhere]">{title}</h3>
                <span className="font-meta text-meta text-muted tabular-nums">{group.items.length}</span>
              </div>
              <ul className="flex flex-col border-t border-hairline">
                {group.items.map((item, i) => (
                  <li key={`${item}-${i}`} className="border-b border-hairline py-2 text-small text-body [overflow-wrap:anywhere]">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </Reveal>
    );
  }

  const items = groups.flatMap((group) => group.items);
  const lead = items.length > 6 ? items.slice(0, 4) : items;
  const rest = items.slice(lead.length);
  return (
    <div className="flex flex-col gap-12">
      <Reveal as="ul" variant="rise" stagger className="grid gap-px overflow-hidden rounded-(--card-radius) border border-hairline bg-hairline sm:grid-cols-2">
        {lead.map((item, i) => {
          const Icon = featureIcon(item);
          return (
            <li key={`${item}-${i}`} className="flex min-w-0 flex-col gap-5 bg-canvas p-(--card-padding)">
              <span className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-(--radius-control) border border-hairline bg-surface text-accent [&_svg]:size-(--icon-md)">
                  <Icon aria-hidden="true" strokeWidth={1.5} />
                </span>
                <span aria-hidden="true" className="font-meta text-meta text-muted tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="font-heading text-title text-ink text-pretty [overflow-wrap:anywhere]">{item}</span>
            </li>
          );
        })}
      </Reveal>
      {rest.length > 0 && (
        <Reveal as="ul" variant="rise" className="grid gap-x-8 sm:grid-cols-2 2xl:grid-cols-3">
          {rest.map((item, i) => {
            const Icon = featureIcon(item);
            return (
              <li key={`${item}-${i}`} className="flex items-start gap-3 border-t border-hairline py-3 text-small text-body [overflow-wrap:anywhere]">
                <Icon aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-(--icon-sm) shrink-0 text-muted" />
                {item}
              </li>
            );
          })}
        </Reveal>
      )}
    </div>
  );
}
