import { Reveal } from "@/components/motion/Reveal";
import { richText } from "@/lib/case-study/text";
import { CaseText, TextBlocks } from "./CaseChapter";

/**
 * Result: the outcome statement, then outcome tiles. Tiles come from the case-study extras when
 * given; otherwise a list the author typed in the result text becomes the tiles. No numbers are
 * added: tiles only restate the result.
 */
export function ProjectImpact({ text, outcomes }: { text: string | null; outcomes?: string[] }) {
  const blocks = richText(text);
  const listIndex = outcomes?.length ? -1 : blocks.findIndex((block) => block.kind === "list");
  const tiles = outcomes?.length
    ? outcomes
    : listIndex >= 0 && blocks[listIndex].kind === "list"
      ? blocks[listIndex].items
      : [];
  const before = listIndex >= 0 ? blocks.slice(0, listIndex) : blocks;
  const after = listIndex >= 0 ? blocks.slice(listIndex + 1) : [];
  const opening = before.map((block) => (block.kind === "p" ? block.text : block.items.join("\n"))).join("\n\n");
  return (
    <div className="flex flex-col gap-10">
      {opening && <CaseText text={opening} />}
      {tiles.length > 0 && (
        <Reveal
          as="ul"
          variant="rise"
          stagger
          aria-label="Outcomes"
          className="grid grid-cols-1 border-t border-l border-hairline sm:grid-cols-2 xl:grid-cols-3"
        >
          {tiles.map((tile, i) => (
            <li key={`${tile}-${i}`} className="flex min-w-0 flex-col gap-4 border-r border-b border-hairline p-5">
              <span aria-hidden="true" className="flex items-center gap-2 font-meta text-meta text-muted tabular-nums">
                <span className="size-1.5 rounded-full bg-accent" />
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-copy font-medium text-ink text-pretty [overflow-wrap:anywhere]">{tile.replace(/\.$/, "")}</span>
            </li>
          ))}
        </Reveal>
      )}
      {after.length > 0 && <TextBlocks blocks={after} />}
    </div>
  );
}
