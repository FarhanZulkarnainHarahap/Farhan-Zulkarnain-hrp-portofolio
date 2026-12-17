"use client";
import { Reveal } from "@/components/motion/Reveal";
import {
  ServerCollection,
  type CollectionState,
} from "@/components/site/ServerCollection";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import {
  displaySkillName,
  groupSkills,
  splitSubgroups,
} from "@/lib/display/skills";
import type { Loaded } from "@/lib/server/content";
import { SkillIcon } from "@/components/ui/skill-icon";
import type { Skill } from "@/types/content";


function SkillList({ skills }: { skills: Skill[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {skills.map((skill) => (
        <li
          key={skill.id}
          className="inline-flex min-h-(--hit-area-min) items-center gap-2 rounded-(--chip-radius) border border-(color:--chip-border) bg-(--chip-bg) px-3.5 text-small text-ink"
        >
          <SkillIcon name={skill.name} />
          {displaySkillName(skill.name)}
        </li>
      ))}
    </ul>
  );
}

/**
 * Two columns from md. With an odd number of categories the first one spans both columns, so the
 * rest pair up and no empty cell is left; with an even number they simply fill the grid.
 */
function FullStackView({ state }: { state: CollectionState<Skill> }) {
  const groups = groupSkills(state.data);
  return (
    <Section
      id="stack"
      eyebrow="Stack"
      title="The full toolkit."
      description="Every technology I use, grouped by category. Database and DevOps tools are listed separately."
      size="wide"
      className="border-t border-hairline"
    >
      {state.loading ? (
        <div
          className="flex flex-col gap-6"
          aria-busy="true"
          aria-label="Loading stack"
        >
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : state.error ? (
        <ErrorState
          title="The stack couldn't be loaded."
          description={state.error}
          onRetry={state.retry}
        />
      ) : groups.length === 0 ? (
        <EmptyState title="The stack will be listed here soon." />
      ) : (
        <Reveal variant="rise" stagger className="grid gap-5 md:grid-cols-2">
          {groups.map((group, index) => {
            const { main, subgroups } = splitSubgroups(group.skills);
            return (
              <div
                key={group.category}
                className={`flex flex-col gap-5 rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding) ${index === 0 && groups.length % 2 === 1 ? "md:col-span-2" : ""}`}
              >
                <h3 className="flex items-baseline gap-3 font-heading text-title text-ink">
                  {group.label}
                  <span className="font-meta text-meta text-muted tabular-nums">
                    {group.skills.length}
                  </span>
                </h3>
                <div className="flex flex-col gap-5">
                  {main.length > 0 && <SkillList skills={main} />}
                  {subgroups.map((sub) => (
                    <div key={sub.label} className="flex flex-col gap-2.5">
                      <h4 className="font-meta text-label text-muted uppercase">
                        {sub.label}
                      </h4>
                      <SkillList skills={sub.skills} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </Reveal>
      )}
    </Section>
  );
}

export function FullStack({ initial }: { initial: Loaded<Skill> }) {
  return (
    <ServerCollection initial={initial} path="/api/skills">
      {(state) => <FullStackView state={state} />}
    </ServerCollection>
  );
}
