import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { ProjectImage } from "@/components/projects/ProjectImage";
import { buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { formatRange, sortExperiences } from "@/lib/display/experiences";
import type { Loaded } from "@/lib/server/content";
import { profile } from "@/lib/site";
import type { Experience, Skill } from "@/types/content";
import { AboutStack } from "./about/AboutStack";
import { CodeCard } from "./about/CodeCard";

/** Engineering approach: the same three facts as the About page (owner-approved copy). */
const approach = [
  { label: "Focus", value: "Full-stack web applications, from interface to database" },
  { label: "Approach", value: "Clear structure, reusable code, careful details" },
  { label: "Currently", value: "API design, admin dashboards, and product delivery" },
];

/**
 * #about: editorial split. Portrait and a small code card on the left, story on the right.
 * Every fact is either owner-approved copy or API data; the data-entry note appears only when the
 * API has a data-entry experience, and it shows that record's own title, company and dates.
 */
export function AboutSection({
  skills,
  experiences,
  cvHref,
  topStack,
}: {
  skills: Loaded<Skill>;
  experiences: Loaded<Experience>;
  cvHref: string;
  topStack: string[];
}) {
  const dataRole = sortExperiences(experiences.data).find((item) =>
    /data/i.test(`${item.title} ${item.description ?? ""}`),
  );
  const cvIsFile = cvHref.startsWith("/api/");

  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-(--nav-height) py-section">
      <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
          <div data-reveal className="about-portrait relative">
            <ProjectImage
              src={profile.image}
              alt={`Portrait of ${profile.name}`}
              sizes="(min-width: 1024px) 420px, 92vw"
              className="aspect-[4/5] shadow-(--shadow-media)"
            />
          </div>
          <CodeCard stack={topStack} />
        </div>

        <div className="flex min-w-0 flex-col gap-10 lg:col-span-7 lg:pt-10">
          <div className="flex flex-col gap-5">
            <p className="font-meta text-label text-muted uppercase">About</p>
            <h2 id="about-title" data-mask-reveal className="font-heading text-headline text-ink text-balance">
              <span className="mask-line"><span>Hi, I&apos;m Farhan. I connect product design</span></span>{" "}
              <span className="mask-line"><span>with solid engineering.</span></span>
            </h2>
            <p data-reveal className="max-w-reading text-copy-lg text-body text-pretty">
              I&apos;m a full-stack engineer based in Medan, Indonesia. I build web
              products from the first interface sketch to deployment, keeping the
              frontend, the API, and the data model consistent with each other.
            </p>
          </div>

          <dl data-reveal="group" className="grid border-t border-hairline">
            {approach.map((fact) => (
              <div
                key={fact.label}
                data-reveal-item
                className="grid gap-1 border-b border-hairline py-4 sm:grid-cols-12 sm:gap-6"
              >
                <dt className="font-meta text-label text-muted uppercase sm:col-span-3 sm:pt-1">{fact.label}</dt>
                <dd className="text-copy text-ink sm:col-span-9">{fact.value}</dd>
              </div>
            ))}
          </dl>

          <AboutStack initial={skills} />

          {dataRole && (
            <aside
              data-reveal
              aria-labelledby="about-data-title"
              className="flex flex-col gap-2 rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding)"
            >
              <p className="font-meta text-label text-amber uppercase">Secondary expertise</p>
              <h3 id="about-data-title" className="font-heading text-title text-ink">
                Data entry and data quality
              </h3>
              <p className="text-copy text-body text-pretty">
                {dataRole.title} at {dataRole.company}
                {formatRange(dataRole) ? ` (${formatRange(dataRole)})` : ""}. The same
                habits (validation, consistency, careful records) shape how I design forms,
                APIs and databases.
              </p>
            </aside>
          )}

          <div data-reveal className="flex flex-wrap items-center gap-3">
            <Link href="/about" className={buttonClasses({ variant: "primary" })}>
              More about me
              <ArrowRight aria-hidden="true" />
            </Link>
            {cvIsFile ? (
              <a href={cvHref} className={buttonClasses({ variant: "secondary" })}>
                <Download aria-hidden="true" />
                Download CV
              </a>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
