import { ContactForm } from "@/components/contact/ContactForm";
import { Entrance } from "@/components/motion/Entrance";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { SectionTransition } from "@/components/motion/SectionTransition";
import { CopyEmail } from "@/components/site/CopyEmail";
import { ExternalMark } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { GitHubMark, LinkedInMark } from "@/components/ui/social-icons";
import { profile } from "@/lib/site";
import { ContactDesk } from "./contact/ContactDesk";

const linkClass =
  "social-link inline-flex min-h-(--hit-area-min) items-center gap-1.5 text-copy text-ink underline decoration-(color:--link-underline) underline-offset-(--link-underline-offset) hover:decoration-current [&_svg]:size-(--icon-sm)";

/**
 * #contact: the calm ending (docs/SECTION_ANIMATION_MAP.md → Contact). Warm copy, verified contact
 * links, a small interactive desk, and the same working form as /contact (POST /api/contact via
 * apiFetch; honest success and error states).
 *
 * Motion: on the home page the headline lines glide in toward each other (a closing statement),
 * the lamp tone takes over the ambient light, the desk lamp's pool of light breathes, the contact
 * links are magnetic and their marks turn on hover, and the form card rises in. On /contact (h1)
 * the same block is the page entrance instead (eyebrow, heading lines, lead, desk, form).
 */
export function ContactSection({
  as: Heading = "h2",
  lines = ["The desk is clear.", "Let's talk."],
  eyebrow,
}: {
  /** h1 on /contact, h2 on the home page. */
  as?: "h1" | "h2";
  lines?: string[];
  eyebrow?: string;
} = {}) {
  const page = Heading === "h1";
  const heading = lines.map((line) => (
    <span key={line} className="block">
      {line}
    </span>
  ));

  const intro = (
    <div className="flex flex-col gap-5">
      {eyebrow &&
        (page ? (
          <p data-intro="eyebrow" className="font-meta text-label text-muted uppercase">
            {eyebrow}
          </p>
        ) : (
          <RevealText as="p" variant="decrypt" className="font-meta text-label text-muted uppercase">
            {eyebrow}
          </RevealText>
        ))}
      {page ? (
        <Heading id="contact-title" className="font-heading text-display-lg text-ink text-balance">
          {heading}
        </Heading>
      ) : (
        <RevealText as={Heading} variant="cross" id="contact-title" className="font-heading text-display-lg text-ink text-balance">
          {heading}
        </RevealText>
      )}
      {page ? (
        <p data-intro="lead" className="max-w-reading text-copy-lg text-body text-pretty">
          A role, a project, or a question: send a message and I&apos;ll reply by email.
        </p>
      ) : (
        <Reveal as="p" variant="fade" delay={0.35} className="max-w-reading text-copy-lg text-body text-pretty">
          A role, a project, or a question: send a message and I&apos;ll reply by email.
        </Reveal>
      )}
      <p data-intro={page ? "status" : undefined} className="flex items-center gap-2.5 text-small text-ink">
        <span aria-hidden="true" className="live-dot live-dot--lg" />
        Open to full-time roles and freelance projects
      </p>
    </div>
  );

  const links = (
    <Reveal as="dl" variant="slide" stagger className="flex flex-col border-t border-hairline">
      <div className="flex flex-col gap-1 border-b border-hairline py-4">
        <dt className="font-meta text-label text-muted uppercase">Email</dt>
        <dd className="flex flex-wrap items-center gap-x-6">
          <MagneticButton strength={5}>
            <a href={`mailto:${profile.email}`} className={linkClass}>
              Write an email
            </a>
          </MagneticButton>
          <CopyEmail />
        </dd>
      </div>
      <div className="flex flex-col gap-1 border-b border-hairline py-4">
        <dt className="font-meta text-label text-muted uppercase">Elsewhere</dt>
        <dd className="flex flex-wrap gap-x-6">
          <MagneticButton strength={5}>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className={linkClass}>
              <GitHubMark className="social-icon" />
              GitHub
              <ExternalMark />
            </a>
          </MagneticButton>
          <MagneticButton strength={5}>
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={linkClass}>
              <LinkedInMark className="social-icon" />
              LinkedIn
              <ExternalMark />
            </a>
          </MagneticButton>
        </dd>
      </div>
      <div className="flex flex-col gap-1 border-b border-hairline py-4">
        <dt className="font-meta text-label text-muted uppercase">Location</dt>
        <dd className="text-copy text-ink">Based in Medan, Indonesia (WIB, UTC+7)</dd>
      </div>
    </Reveal>
  );

  const formCard = "rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding) shadow-(--shadow-raised) md:p-10 lg:col-span-7 lg:self-start";

  if (page)
    return (
      <section id="contact" aria-labelledby="contact-title" className="pt-section-sm pb-section">
        <Container size="wide">
          <Entrance className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
            {/* Phones: the column dissolves so the form follows the introduction, then the direct
                links, then the desk illustration; from lg it is the left column as before. */}
            <div className="flex flex-col gap-8 max-lg:contents lg:col-span-5">
              {intro}
              <div data-intro="visual" className="max-lg:order-3">
                <ContactDesk formSelector="#contact form" />
              </div>
              <div className="max-lg:order-2">{links}</div>
            </div>
            <div data-intro="visual" className={`${formCard} max-lg:order-1`}>
              <ContactForm />
            </div>
          </Entrance>
        </Container>
      </section>
    );

  return (
    <section id="contact" data-tone="lamp" aria-labelledby="contact-title" className="relative pb-section">
      <SectionTransition label="Contact" from="center" />
      <Container size="wide" className="grid gap-12 pt-14 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex flex-col gap-8 lg:col-span-5">
          {intro}
          <Reveal variant="tilt">
            <ContactDesk formSelector="#contact form" />
          </Reveal>
          {links}
        </div>
        <Reveal variant="rise" delay={0.15} className={formCard}>
          <ContactForm />
        </Reveal>
      </Container>
    </section>
  );
}
