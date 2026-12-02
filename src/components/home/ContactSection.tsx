import { ContactForm } from "@/components/contact/ContactForm";
import { CopyEmail } from "@/components/site/CopyEmail";
import { ExternalMark } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { profile } from "@/lib/site";
import { ContactDesk } from "./contact/ContactDesk";

const linkClass =
  "inline-flex min-h-(--hit-area-min) items-center gap-1.5 text-copy text-ink underline decoration-(color:--link-underline) underline-offset-(--link-underline-offset) hover:decoration-current [&_svg]:size-(--icon-sm)";

/**
 * #contact: the calm ending. Warm copy, verified contact links, a small interactive desk, and the
 * same working form as /contact (POST /api/contact via apiFetch; honest success and error states).
 */
export function ContactSection() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-(--nav-height) border-t border-hairline py-section">
      <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-16 [&>*]:min-w-0">
        <div className="flex flex-col gap-8 lg:col-span-5">
          <div className="flex flex-col gap-5">
            <h2 id="contact-title" data-mask-reveal className="font-heading text-display-lg text-ink text-balance">
              <span className="mask-line"><span>The desk is clear.</span></span>{" "}
              <span className="mask-line"><span>Let&apos;s talk.</span></span>
            </h2>
            <p data-reveal className="max-w-reading text-copy-lg text-body text-pretty">
              A role, a project, or a question: send a message and I&apos;ll reply by email.
            </p>
            <p data-reveal className="flex items-center gap-2.5 text-small text-ink">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-pill bg-success" />
              Open to full-time roles and freelance projects
            </p>
          </div>
          <div data-reveal>
            <ContactDesk formSelector="#contact form" />
          </div>
          <dl data-reveal className="flex flex-col border-t border-hairline">
            <div className="flex flex-col gap-1 border-b border-hairline py-4">
              <dt className="font-meta text-label text-muted uppercase">Email</dt>
              <dd className="flex flex-wrap items-center gap-x-6">
                <a href={`mailto:${profile.email}`} className={linkClass}>
                  Write an email
                </a>
                <CopyEmail />
              </dd>
            </div>
            <div className="flex flex-col gap-1 border-b border-hairline py-4">
              <dt className="font-meta text-label text-muted uppercase">Elsewhere</dt>
              <dd className="flex flex-wrap gap-x-6">
                <a href={profile.github} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  GitHub
                  <ExternalMark />
                </a>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  LinkedIn
                  <ExternalMark />
                </a>
              </dd>
            </div>
            <div className="flex flex-col gap-1 border-b border-hairline py-4">
              <dt className="font-meta text-label text-muted uppercase">Location</dt>
              <dd className="text-copy text-ink">Based in Medan, Indonesia (WIB, UTC+7)</dd>
            </div>
          </dl>
        </div>
        <div className="rounded-(--card-radius) border border-hairline bg-surface p-(--card-padding) shadow-(--shadow-raised) md:p-10 lg:col-span-7 lg:self-start">
          <ContactForm />
        </div>
      </Container>
    </section>
  );
}
