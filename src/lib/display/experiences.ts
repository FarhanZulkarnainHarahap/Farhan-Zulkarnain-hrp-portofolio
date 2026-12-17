/** Display-only helpers for API experiences. */
import type { Experience } from "@/types/content";

const time = (value?: string | null) => {
  const t = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(t) ? 0 : t;
};

/** Current roles first, then most recent start date; sortOrder breaks ties. */
export function sortExperiences(items: Experience[]) {
  return [...items].sort(
    (a, b) =>
      Number(b.current) - Number(a.current) ||
      time(b.startDate) - time(a.startDate) ||
      (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
}

const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "Jan 2024 – Present" / "Mar 2022 – Dec 2023" (DESIGN.md → Voice → dates). */
export function formatRange(
  item: Pick<Experience, "startDate" | "endDate" | "current">,
) {
  const start = time(item.startDate)
    ? monthYear.format(new Date(item.startDate))
    : "";
  const end = item.current
    ? "Present"
    : time(item.endDate)
      ? monthYear.format(new Date(item.endDate!))
      : "";
  return [start, end].filter(Boolean).join(" – ");
}

export type DescriptionBlock = { kind: "p"; text: string } | { kind: "list"; items: string[] };

const BULLET = /^\s*(?:[-*•·–]|\d+[.)])\s+/;

/**
 * An experience description as typed in the dashboard: lines that start with a bullet ("- ", "• ",
 * "1.") become one list, other lines stay paragraphs with their line breaks.
 */
export function descriptionBlocks(text: string | null | undefined): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  for (const line of (text ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    const last = blocks.at(-1);
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "").trim();
      if (!item) continue;
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else if (line.trim()) {
      if (last?.kind === "p") last.text += `\n${line.trim()}`;
      else blocks.push({ kind: "p", text: line.trim() });
    } else if (last?.kind === "p") {
      blocks.push({ kind: "p", text: "" });
    }
  }
  return blocks.filter((block) => block.kind === "list" || block.text);
}
