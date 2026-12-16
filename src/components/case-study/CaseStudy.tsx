import { NextSteps } from "@/components/site/NextSteps";
import type { CaseStudyExtras } from "@/content/case-studies";
import { displayTags, projectYear, splitCaseType, displayFeatures } from "@/lib/display/projects";
import { featureGroups, joinTagFragments, richText, stackGroups } from "@/lib/case-study/text";
import type { SizedMedia } from "@/lib/case-study/media";
import { safeHref } from "@/lib/site";
import type { Project } from "@/services/api";
import { CaseChapter, CaseText, TextBlocks } from "./CaseChapter";
import { EngineeringHighlights } from "./EngineeringHighlights";
import { FeatureShowcase } from "./FeatureShowcase";
import { MediaLightbox } from "./MediaLightbox";
import { NextProject } from "./NextProject";
import { ProjectGallery } from "./ProjectGallery";
import { ProjectHero } from "./ProjectHero";
import { ProjectImpact } from "./ProjectImpact";
import { ProjectWorkflow } from "./ProjectWorkflow";
import { TechStack } from "./TechStack";

type Teaser = Pick<Project, "id" | "title" | "description" | "imageUrl" | "caseType">;

const filled = (value: string | null | undefined): value is string => Boolean(value?.trim());

/**
 * Case study page. Data: the API project (always), its media (cover + extras, already sized on
 * the server) and the optional extras from src/content/case-studies.ts. Every chapter renders
 * only when it has content, and chapters are numbered in the order they appear.
 */
export function CaseStudy({
  project,
  media,
  extras = {},
  previous,
  next,
  position,
}: {
  project: Project;
  media: SizedMedia[];
  extras?: CaseStudyExtras;
  previous: Teaser | null;
  next: Teaser | null;
  position: { index: number; total: number } | null;
}) {
  const types = splitCaseType(project.caseType);
  const stack = displayTags(joinTagFragments(project.tags ?? []));
  const features = featureGroups(displayFeatures(project.features));
  const description = richText(project.description);
  const [lead, ...overview] = description;
  const [cover, ...gallery] = media;

  const chapters: { id: string; title: string; body: React.ReactNode }[] = [];
  if (overview.length)
    chapters.push({ id: "overview", title: "Overview", body: <TextBlocks blocks={overview} /> });
  if (filled(project.caseProblem))
    chapters.push({ id: "problem", title: "Problem", body: <CaseText text={project.caseProblem} /> });
  if (filled(project.caseSolution))
    chapters.push({ id: "solution", title: "Solution", body: <CaseText text={project.caseSolution} /> });
  // The screens sit between the story (problem, solution) and the detail (flow, features, …).
  const galleryAfter = chapters.length;
  if (extras.workflow?.length)
    chapters.push({ id: "how-it-works", title: "How it works", body: <ProjectWorkflow steps={extras.workflow} /> });
  if (features.length)
    chapters.push({ id: "features", title: "Features", body: <FeatureShowcase groups={features} /> });
  if (stack.length)
    chapters.push({ id: "stack", title: "Tech stack", body: <TechStack groups={stackGroups(stack)} /> });
  if (extras.highlights?.length)
    chapters.push({
      id: "engineering",
      title: "Engineering highlights",
      body: <EngineeringHighlights items={extras.highlights} />,
    });
  if (filled(project.caseResult))
    chapters.push({
      id: "result",
      title: "Result",
      body: <ProjectImpact text={project.caseResult} outcomes={extras.outcomes} />,
    });

  const chapter = (item: (typeof chapters)[number], i: number) => (
    <CaseChapter key={item.id} id={item.id} number={i + 1} title={item.title}>
      {item.body}
    </CaseChapter>
  );

  return (
    <article id="case-study">
      <ProjectHero
        title={project.title}
        lead={lead?.kind === "p" ? lead.text : project.description || null}
        demo={safeHref(project.demoUrl)}
        repo={safeHref(project.repoUrl)}
        facts={{ year: projectYear(project), role: extras.role, types, live: Boolean(safeHref(project.demoUrl)), stack }}
        position={position}
        cover={cover ?? null}
      />
      {chapters.slice(0, galleryAfter).map(chapter)}
      <ProjectGallery media={gallery} startIndex={1} />
      {chapters.slice(galleryAfter).map((item, i) => chapter(item, galleryAfter + i))}
      <NextProject next={next} previous={previous} />
      <NextSteps
        title="Have a project in mind?"
        primary={{ href: "/contact", label: "Get in touch" }}
        secondary={{ href: "/projects", label: "All projects" }}
      />
      {media.length > 0 && (
        <MediaLightbox
          scope="case-study"
          items={media.map(({ src, alt, caption }) => ({ src, alt, caption }))}
        />
      )}
    </article>
  );
}
