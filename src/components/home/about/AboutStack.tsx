"use client";
import { m } from "framer-motion";
import { Reveal } from "@/components/motion/Reveal";
import { SPRING } from "@/lib/motion/config";
import { useState } from "react";
import { ServerCollection, type CollectionState } from "@/components/site/ServerCollection";
import { ErrorState } from "@/components/ui/error-state";
import { SkillIcon } from "@/components/ui/skill-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { displaySkillName, groupSkills } from "@/lib/display/skills";
import type { Loaded } from "@/lib/server/content";
import { cn } from "@/lib/utils";
import type { Skill } from "@/types/content";

/**
 * Verified stack from /api/skills. The category labels are toggle buttons (aria-pressed): choosing
 * one highlights its skills and dims the rest; choosing it again shows everything. Hover previews
 * the same highlight on pointer devices. Without JS every skill is listed, grouped.
 */
function StackView({ state }: { state: CollectionState<Skill> }) {
  const groups = groupSkills(state.data);
  const [pinned, setPinned] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const focus = preview ?? pinned;

  if (state.loading)
    return <Skeleton className="h-32 w-full" aria-label="Loading skills" />;
  if (state.error)
    return <ErrorState title="Skills couldn't be loaded." description={state.error} onRetry={state.retry} />;
  if (!groups.length) return null;

  return (
    <Reveal variant="fade" className="flex flex-col gap-4" data-testid="about-stack">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Highlight a skill category">
        <span className="mr-1 font-meta text-label text-muted uppercase">Stack</span>
        {groups.map((group) => (
          <button
            key={group.category}
            type="button"
            aria-pressed={pinned === group.category}
            onClick={() => setPinned((value) => (value === group.category ? null : group.category))}
            onPointerEnter={(event) => event.pointerType === "mouse" && setPreview(group.category)}
            onPointerLeave={() => setPreview(null)}
            className={cn(
              "relative isolate inline-flex min-h-(--chip-height) items-center rounded-pill border px-3 text-small font-medium transition-colors duration-(--duration-fast) ease-standard",
              "after:absolute after:inset-x-0 after:top-1/2 after:h-(--hit-area-min) after:-translate-y-1/2",
              "border-(color:--ui-field) text-body hover:text-ink aria-pressed:border-accent aria-pressed:text-ink",
            )}
          >
            {/* The pressed fill slides from one category to the next (shared layout). */}
            {pinned === group.category && (
              <m.span layoutId="stack-pill" transition={SPRING.layout} aria-hidden="true" className="absolute inset-0 -z-10 rounded-pill bg-accent-soft" />
            )}
            {group.label}
            <span className="ml-1.5 font-meta text-meta text-muted">{group.skills.length}</span>
          </button>
        ))}
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Technologies">
        {groups.flatMap((group) =>
          group.skills.map((skill) => {
            const dim = focus !== null && focus !== group.category;
            return (
              <m.li
                key={skill.id}
                data-category={group.category}
                data-dim={dim || undefined}
                whileHover={{ y: -3 }}
                transition={SPRING.hover}
                className={cn(
                  "skill-chip inline-flex min-h-(--chip-height) items-center gap-2 rounded-pill border border-(color:--chip-border) bg-(--chip-bg) px-3 font-meta text-meta text-ink",
                  "transition-[opacity,translate,border-color] duration-(--duration-base) ease-standard",
                  "data-dim:opacity-35",
                  focus === group.category && "-translate-y-0.5 border-accent motion-reduce:translate-y-0",
                )}
              >
                <SkillIcon name={skill.name} />
                {displaySkillName(skill.name)}
              </m.li>
            );
          }),
        )}
      </ul>
    </Reveal>
  );
}

export function AboutStack({ initial }: { initial: Loaded<Skill> }) {
  return (
    <ServerCollection<Skill> initial={initial} path="/api/skills">
      {(state) => <StackView state={state} />}
    </ServerCollection>
  );
}
