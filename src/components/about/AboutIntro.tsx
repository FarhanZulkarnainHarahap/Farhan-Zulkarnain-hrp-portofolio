import { Entrance } from "@/components/motion/Entrance";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { ProjectImage } from "@/components/projects/ProjectImage";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatRange, sortExperiences } from "@/lib/display/experiences";
import { profile } from "@/lib/site";
import type { Experience } from "@/types/content";

/** Owner-approved facts (same copy as before the redesign). */
const facts = [
  { label: "Focus", value: "Full-stack web applications" },
  { label: "Approach", value: "Clear structure, reusable code, careful details" },
  { label: "Currently", value: "API design, admin dashboards, and product delivery" },
  { label: "Based in", value: "Medan, Indonesia (WIB, UTC+7)" },
];

/**
 * #profile: the opening composition of /about. Copy left (H1, bio, facts, actions), portrait right
 * with an offset amber frame (a quiet nod to the desk lamp). The data-entry note only appears when
 * the API has a data-entry experience and quotes that record (title, company, dates).
 */
export function AboutIntro({ cvHref, experiences }: { cvHref: string; experiences: Experience[] }) {
  const cvIsFile = cvHref.startsWith("/api/");
  const dataRole = sortExperiences(experiences).find((item) => /data/i.test(`${item.title} ${item.description ?? ""}`));
  return (
    <Entrance as="section" id="profile" aria-labelledby="about-title" className="pt-section-sm pb-section">
      <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex flex-col gap-8 lg:col-span-7">
          <div className="flex flex-col gap-5">
            <p data-intro="eyebrow" className="font-meta text-label text-muted uppercase">About</p>
            <h1 id="about-title" className="font-heading text-display-lg text-ink text-balance">
              Developer, from interface to database.
            </h1>
            <span aria-hidden="true" data-intro-line className="block h-0.5 w-16 bg-amber" />
            <p data-intro="lead" className="max-w-reading font-heading text-title text-ink text-pretty">
              Hi, I&apos;m Farhan. I connect product design with solid engineering.
            </p>
            <p data-intro="lead" className="max-w-reading text-copy-lg text-body text-pretty">
              I&apos;m a full-stack developer and data entry specialist based in Medan, Indonesia. I build web products from the
              first interface sketch to deployment, keeping the frontend, the API, and the data model
              consistent with each other.
            </p>
          </div>
          <dl data-intro="status" className="grid border-t border-hairline sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-1 border-b border-hairline py-4 sm:pr-6">
                <dt className="font-meta text-label text-muted uppercase">{fact.label}</dt>
                <dd className="text-copy text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>
          {dataRole && (
            <p data-intro="status" className="max-w-reading border-l-2 border-amber pl-4 text-small text-body text-pretty">
              <span className="font-medium text-ink">Secondary expertise: data entry.</span>{" "}
              {dataRole.title} at {dataRole.company}
              {formatRange(dataRole) ? ` (${formatRange(dataRole)})` : ""}. The same care for
              validation and consistent records shapes my forms, APIs and databases.
            </p>
          )}
          <div data-intro="cta" className="flex flex-wrap items-center gap-3">
            {cvIsFile ? (
              <a href={cvHref} className={buttonClasses({ variant: "cta", size: "lg" })}>
                <Download aria-hidden="true" />
                Download CV
              </a>
            ) : (
              <Link href={cvHref} className={buttonClasses({ variant: "cta", size: "lg" })}>
                Download CV
              </Link>
            )}
            <Link href="/#contact" className={buttonClasses({ variant: "secondary", size: "lg" })}>
              Get in touch
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div data-intro="visual" className="lg:col-span-5 lg:pt-8">
          <figure className="about-portrait-frame relative mx-auto max-w-[28rem] lg:mx-0">
            <ProjectImage
              src={profile.image}
              alt={`Portrait of ${profile.name}`}
              priority
              sizes="(min-width: 1024px) 420px, 92vw"
              className="aspect-[4/5] shadow-(--shadow-media)"
            />
            <figcaption className="mt-4 font-meta text-meta text-muted">
              {profile.name} · Medan, Indonesia
            </figcaption>
          </figure>
        </div>
      </Container>
    </Entrance>
  );
}
