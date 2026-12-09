import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { AmbientMotion } from "@/components/motion/AmbientMotion";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { Reveal } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { RevealText } from "@/components/motion/RevealText";
import { SectionTransition } from "@/components/motion/SectionTransition";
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
 * #about: editorial storytelling (docs/SECTION_ANIMATION_MAP.md → About). Distinct from the hero:
 * the heading arrives word by word, the lead brightens as it is read (scroll-scrubbed), the facts
 * slide in on a drawn rule, the portrait opens like a curtain and keeps a slow parallax inside its
 * floating amber frame, and the code card tilts in, then types itself. Facts are owner-approved
 * copy or API data; the data-entry note appears only when the API has that experience.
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
    <section id="about" data-tone="warm" aria-labelledby="about-title" className="relative pb-section">
      <SectionTransition label="About" from="left" />
      <Container size="wide" className="grid gap-12 pt-14 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-5">
          <figure className="about-portrait-frame about-portrait-frame--float relative">
            <RevealImage variant="curtain" parallax={6} className="aspect-[4/5] rounded-(--media-radius) shadow-(--shadow-media)">
              <ProjectImage
                src={profile.image}
                alt={`Portrait of ${profile.name}`}
                sizes="(min-width: 1024px) 420px, 92vw"
                className="aspect-auto h-full rounded-none"
              />
            </RevealImage>
          </figure>
          <Reveal variant="tilt">
            <CodeCard stack={topStack} />
          </Reveal>
        </div>

        <div className="flex min-w-0 flex-col gap-10 lg:col-span-7 lg:pt-10">
          <div className="flex flex-col gap-5">
            <RevealText as="h2" variant="words" id="about-title" className="font-heading text-headline text-ink text-balance">
              Hi, I&apos;m Farhan. I connect product design with solid engineering.
            </RevealText>
            <RevealText as="p" variant="scrub" className="max-w-reading text-copy-lg text-body text-pretty">
              I&apos;m a full-stack developer and data entry specialist based in Medan, Indonesia. I build web products from the
              first interface sketch to deployment, keeping the frontend, the API, and the data
              model consistent with each other.
            </RevealText>
          </div>

          <div>
            <Reveal variant="draw" aria-hidden="true" className="h-px w-full bg-hairline" />
            <Reveal as="dl" variant="slide" stagger className="grid">
              {approach.map((fact) => (
                <div key={fact.label} className="grid gap-1 border-b border-hairline py-4 sm:grid-cols-12 sm:gap-6">
                  <dt className="font-meta text-label text-muted uppercase sm:col-span-3 sm:pt-1">{fact.label}</dt>
                  <dd className="text-copy text-ink sm:col-span-9">{fact.value}</dd>
                </div>
              ))}
            </Reveal>
          </div>

          <AboutStack initial={skills} />

          {dataRole && (
            <Reveal
              as="aside"
              variant="rise"
              aria-labelledby="about-data-title"
              className="relative flex flex-col gap-2 overflow-hidden rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding)"
            >
              <AmbientMotion variant="pulse" className="inset-0" />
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
            </Reveal>
          )}

          <Reveal variant="rise" stagger className="flex flex-wrap items-center gap-3">
            <MagneticButton>
              <Link href="/about" className={buttonClasses({ variant: "primary" })}>
                More about me
                <ArrowRight aria-hidden="true" />
              </Link>
            </MagneticButton>
            {cvIsFile ? (
              <a href={cvHref} className={buttonClasses({ variant: "secondary" })}>
                <Download aria-hidden="true" />
                Download CV
              </a>
            ) : null}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
