import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/case-study/CaseStudy";
import { caseStudies } from "@/content/case-studies";
import { uniqueMedia, withRatio, type ProjectMedia } from "@/lib/case-study/media";
import { findProjectBySlug, getProjectSlug } from "@/lib/portfolio/projects";
import { getCachedProjectImages, getCachedProjects } from "@/lib/server/content";
import { measureMedia } from "@/lib/server/image-size";

type Props = { params: Promise<{ slug: string }> };

// Same logic as before the redesign: getProjects (cached) + findProjectBySlug + notFound.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const project = findProjectBySlug(await getCachedProjects(), slug);
    return project
      ? {
          title: project.title,
          description: project.description,
          alternates: { canonical: `/projects/${getProjectSlug(project)}` },
          // Image: ./opengraph-image.tsx (title, case type, project image).
          openGraph: {
            type: "article",
            title: project.title,
            description: project.description,
            url: `/projects/${getProjectSlug(project)}`,
          },
          twitter: {
            card: "summary_large_image",
            title: project.title,
            description: project.description,
          },
        }
      : { title: "Project not found" };
  } catch {
    return { title: "Project" };
  }
}

export default async function ProjectPage({ params }: Props) {
  await connection();
  const { slug } = await params;
  const projects = await getCachedProjects();
  const project = findProjectBySlug(projects, slug);
  if (!project) notFound();
  const index = projects.indexOf(project);
  const neighbour = (i: number) =>
    i >= 0 && i < projects.length ? projects[i] : null;
  const extras = caseStudies[getProjectSlug(project)] ?? {};

  // Cover (API imageUrl), then API `images` if the backend sends them, then local extras.
  const cover: ProjectMedia[] = project.imageUrl?.trim()
    ? [{ src: project.imageUrl, alt: `${project.title} screenshot`, caption: extras.coverCaption, kind: "cover" }]
    : [];
  const fromApi = (await getCachedProjectImages(project.id)).map((image, i) => ({
    ...image,
    alt: image.alt || `${project.title} screenshot ${i + 2}`,
  }));
  const media = (await measureMedia(uniqueMedia([...cover, ...fromApi, ...(extras.media ?? [])]))).map(withRatio);

  return (
    <main id="main-content" className="flex-1">
      <CaseStudy
        project={project}
        media={media}
        extras={extras}
        previous={neighbour(index - 1)}
        // The last case study leads back to the first one.
        next={neighbour(index + 1) ?? (projects.length > 1 ? projects[0] : null)}
        position={{ index: index + 1, total: projects.length }}
      />
    </main>
  );
}
