import type { Metadata } from "next";
import { connection } from "next/server";
import { DocumentsSection } from "@/components/about/DocumentsSection";
import { FullStack } from "@/components/about/FullStack";
import { AboutIntro } from "@/components/about/AboutIntro";
import { HowIWork } from "@/components/about/HowIWork";
import { NextSteps } from "@/components/site/NextSteps";
import { cvHref } from "@/components/site/nav";
import { loadDocuments, loadExperiences, loadSkills } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Farhan Zulkarnain Harahap, a full-stack developer and data entry specialist in Medan: background, approach, full stack, CV, and certificates.",
  alternates: { canonical: "/about" },
  // Own title/description/url for social cards (images come from ./opengraph-image.tsx).
  openGraph: {
    title: "About · Farhan Zulkarnain Harahap",
    description:
      "About Farhan Zulkarnain Harahap, a full-stack developer and data entry specialist in Medan: background, approach, full stack, CV, and certificates.",
    url: "/about",
  },
  twitter: {
    card: "summary_large_image",
    title: "About · Farhan Zulkarnain Harahap",
    description:
      "About Farhan Zulkarnain Harahap, a full-stack developer and data entry specialist in Medan: background, approach, full stack, CV, and certificates.",
  },
};

/** Standalone About page. Anchors #profile, #stack and #documents are targets of 308 redirects. */
export default async function AboutPage() {
  await connection();
  const [skills, documents, experiences] = await Promise.all([
    loadSkills(),
    loadDocuments(),
    loadExperiences(),
  ]);
  return (
    <main id="main-content" className="flex-1">
      <AboutIntro cvHref={cvHref(documents.data)} experiences={experiences.data} />
      <FullStack initial={skills} />
      <HowIWork />
      <DocumentsSection initial={documents} />
      <NextSteps
        title="Next: see the journey."
        primary={{ href: "/journey", label: "See the journey" }}
        secondary={{ href: "/contact", label: "Get in touch" }}
      />
    </main>
  );
}
