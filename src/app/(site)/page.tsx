import type { Metadata } from "next";
import { connection } from "next/server";
import { AboutSection } from "@/components/home/AboutSection";
import { ContactSection } from "@/components/home/ContactSection";
import { HeroSection, type HeroProof } from "@/components/home/HeroSection";
import { JourneySection } from "@/components/home/JourneySection";
import { ProjectsSection } from "@/components/home/ProjectsSection";
import { cvHref } from "@/components/site/nav";
import { topStack } from "@/lib/display/projects";
import { countTechnologies } from "@/lib/display/skills";
import { getHomeContent, loadDocuments } from "@/lib/server/content";

// Title/description come from the root defaults.
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * One page, six parts in order (DESIGN.md §5): Hero → About → Projects → Journey → Contact →
 * Footer (from the site frame). Rendered on the server per request from cached API reads, so all
 * text and data are in the initial HTML; a failed collection only affects its own section.
 * No content-visibility deferral: anchored sections must have their real height so /#journey lands
 * exactly where it should.
 */
export default async function HomePage() {
  await connection();
  const [{ projects, skills, experiences }, documents] = await Promise.all([
    getHomeContent(),
    loadDocuments(),
  ]);

  const proof: HeroProof =
    projects.error && skills.error
      ? null
      : {
          projects: projects.data.length,
          technologies: countTechnologies(skills.data),
          stack: topStack(skills.data, projects.data, 3),
        };

  return (
    <main id="main-content" className="flex-1">
      <HeroSection proof={proof} />
      <AboutSection
        skills={skills}
        experiences={experiences}
        cvHref={cvHref(documents.data)}
        topStack={topStack(skills.data, projects.data, 4)}
      />
      <ProjectsSection initial={projects} />
      <JourneySection initial={experiences} projects={projects.data} />
      <ContactSection />
    </main>
  );
}
