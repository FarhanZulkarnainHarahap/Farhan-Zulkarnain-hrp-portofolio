import type { Metadata } from "next";
import { connection } from "next/server";
import { Timeline } from "@/components/journey/Timeline";
import { Entrance } from "@/components/motion/Entrance";
import { NextSteps } from "@/components/site/NextSteps";
import { findCv } from "@/components/site/nav";
import { documentCategoryLabel, documentDownloadHref } from "@/lib/display/documents";
import { loadDocuments, loadExperiences } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Journey",
  description:
    "Work experience and learning path of Farhan Zulkarnain Harahap, full-stack developer and data entry specialist.",
  alternates: { canonical: "/journey" },
  // Own title/description/url for social cards (images come from ./opengraph-image.tsx).
  openGraph: {
    title: "Journey · Farhan Zulkarnain Harahap",
    description:
      "Work experience and learning path of Farhan Zulkarnain Harahap, full-stack developer and data entry specialist.",
    url: "/journey",
  },
  twitter: {
    card: "summary_large_image",
    title: "Journey · Farhan Zulkarnain Harahap",
    description:
      "Work experience and learning path of Farhan Zulkarnain Harahap, full-stack developer and data entry specialist.",
  },
};

/**
 * Full timeline from /api/experiences (no hardcoded milestones), with a sticky introduction and the
 * education/certificate documents from /api/documents (names and downloads only; the API stores no
 * dates for them, so none are shown).
 */
export default async function JourneyPage() {
  await connection();
  const [experiences, documents] = await Promise.all([loadExperiences(), loadDocuments()]);
  const credentials = documents.data.filter((doc) => !findCv([doc]));
  return (
    <main id="main-content" className="flex-1 pt-section-sm">
      <Timeline
        initial={experiences}
        aside={
          <>
            <Entrance className="flex flex-col gap-5">
              <p data-intro="eyebrow" className="font-meta text-label text-muted uppercase">Journey</p>
              <h1 className="font-heading text-display-lg text-ink text-balance">Experience &amp; learning</h1>
              <span aria-hidden="true" data-intro-line className="block h-0.5 w-16 bg-amber" />
              <p data-intro="lead" className="text-copy-lg text-body text-pretty">
                Roles, training, and projects that shaped how I build software. Newest first; the rail
                fills as you read.
              </p>
            </Entrance>
            {credentials.length > 0 && (
              <section aria-labelledby="credentials-title" className="flex flex-col gap-3 rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding) max-lg:order-last">
                <h2 id="credentials-title" className="font-meta text-label text-amber uppercase">Education &amp; certificates</h2>
                <ul className="flex flex-col">
                  {credentials.map((doc) => (
                    <li key={doc.id} className="border-t border-hairline first:border-t-0">
                      <a href={documentDownloadHref(doc)} className="flex min-h-(--hit-area-min) items-center justify-between gap-3 py-2 text-small text-ink hover:text-accent">
                        <span className="[overflow-wrap:anywhere]">{doc.name}</span>
                        <span className="shrink-0 font-meta text-meta text-muted">{documentCategoryLabel(doc.category)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        }
      />
      <NextSteps
        title="Next: see the projects."
        primary={{ href: "/projects", label: "See the projects" }}
      />
    </main>
  );
}
