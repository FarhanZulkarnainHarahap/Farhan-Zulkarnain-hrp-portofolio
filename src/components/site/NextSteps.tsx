import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { Container } from "@/components/ui/container";

/** Closing band that points to the next page in the visitor's path (docs/PAGE_MAP.md). */
export function NextSteps({
  title,
  primary,
  secondary,
}: {
  title: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section aria-label="Next steps" className="py-section">
      <Container size="wide">
        <Reveal variant="draw" className="h-px w-full bg-hairline" aria-hidden="true" />
        <div className="flex flex-col gap-6 pt-10 md:flex-row md:items-center md:justify-between">
          <RevealText as="p" variant="words" className="font-heading text-headline text-ink text-balance">
            {title}
          </RevealText>
          <Reveal variant="rise" stagger className="flex flex-wrap items-center gap-3">
            <MagneticButton>
              <Link
                href={primary.href}
                className={buttonClasses({ variant: "primary", size: "lg" })}
              >
                {primary.label}
                <ArrowRight aria-hidden="true" />
              </Link>
            </MagneticButton>
            {secondary && (
              <Link
                href={secondary.href}
                className={buttonClasses({ variant: "secondary", size: "lg" })}
              >
                {secondary.label}
              </Link>
            )}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
