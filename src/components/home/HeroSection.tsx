import { MagneticButton } from "@/components/motion/MagneticButton";
import Link from "next/link";
import { Fragment } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { HERO_MEDIA } from "@/lib/hero/media";
import { HeroMotion } from "./hero/HeroMotion";
import { HeroPlayerLoader } from "./hero/HeroPlayerLoader";

export type HeroProof = {
  projects: number;
  technologies: number;
  stack: string[];
} | null;

/**
 * #home: the only pinned, cinematic section (DESIGN.md §6).
 *
 * Server HTML is complete on its own: the poster (final, widest frame of the render), the live
 * headline, lead, CTAs and the skip link. With JS and motion allowed, HeroPlayerLoader turns the
 * section into a tall scroll track with a sticky stage and scrubs the frame sequence (Phase 06).
 * Text is never baked into the render.
 */
export function HeroSection({ proof }: { proof: HeroProof }) {
  const { poster } = HERO_MEDIA;
  return (
    <section id="home" aria-labelledby="hero-title" className="hero" data-hero>
      <div className="hero__stage" data-hero-stage>
        {/* Background plane (pointer 4 px): poster, frame canvas and the desk hotspots move
            together, so hotspots stay locked to their objects. The inner layer breathes while idle.
            Overscanned so parallax and breathing never show an edge. */}
        <div className="hero__scene" data-hero-scene>
          <div className="hero__scene-idle">
            <picture className="hero__poster" data-hero-poster>
              <source media="(max-aspect-ratio: 4/5)" type="image/avif" srcSet={poster.mobile.avif} />
              <source media="(max-aspect-ratio: 4/5)" type="image/webp" srcSet={poster.mobile.webp} />
              <source type="image/avif" srcSet={poster.desktop.avifSrcSet} sizes="100vw" />
              <img
                src={poster.desktop.webp}
                srcSet={poster.desktop.webpSrcSet}
                sizes="100vw"
                alt="An empty modern office cafeteria at night seen from a wooden desk with an open laptop, printed reports, a notebook, a coffee mug and a desk lamp; the city glows through floor-to-ceiling windows."
                width={poster.desktop.width}
                height={poster.desktop.height}
                fetchPriority="high"
                decoding="async"
              />
            </picture>
            <div className="hero__canvas-slot" data-hero-canvas-slot aria-hidden="true" />
            <HeroPlayerLoader />
          </div>
        </div>
        {/* Middle plane (pointer 7 px): city and lamp light drifting slowly. */}
        <div className="hero__light" data-hero-light aria-hidden="true" />
        <div className="hero__scrim" aria-hidden="true" />
        {/* Foreground plane (pointer 11 px, scroll drift): dust in the lamp light. */}
        <div className="hero__dust" data-hero-dust aria-hidden="true">
          <div className="absolute inset-0" data-hero-dust-scroll>
            <div className="hero__dust-inner" />
          </div>
        </div>
        <div className="hero__veil" aria-hidden="true" />
        <div className="hero__fade" aria-hidden="true" />
        <a href="#about" className="hero__skip" data-hero-skip>
          Skip intro
          <ArrowDown aria-hidden="true" />
        </a>
        <HeroMotion />

        <div className="hero__content">
          {/* Copy: never follows the pointer; HeroMotion fades it with the scroll. */}
          <div className="hero__copy mx-auto flex w-full max-w-wide flex-col gap-6 px-gutter">
            <p data-intro="eyebrow" className="font-meta text-label text-body uppercase">
              Farhan Zulkarnain Harahap · <span className="whitespace-nowrap">Full-Stack Developer</span> &amp;{" "}
              <span className="whitespace-nowrap">Data Entry Specialist</span>
            </p>
            <h1
              id="hero-title"
              className="max-w-[17ch] font-heading text-display-xl text-ink text-balance"
            >
              Building digital experiences. Bringing order to data.
            </h1>
            <p
              data-intro="lead"
              className="max-w-[34rem] text-copy-lg text-body text-pretty"
            >
              I build web applications end to end, from a clear interface to the
              API and database behind it, with the same care for the data that
              flows through them.
            </p>
            <div data-intro="cta" className="flex flex-wrap items-center gap-3">
              <MagneticButton>
                <Link href="/#projects" className={buttonClasses({ variant: "cta", size: "lg" })}>
                  Explore Projects
                  <ArrowRight aria-hidden="true" />
                </Link>
              </MagneticButton>
              <MagneticButton>
                <Link href="/#contact" className={buttonClasses({ variant: "secondary", size: "lg", className: "bg-(--nav-bg) backdrop-blur-(--nav-blur)" })}>
                  Contact
                </Link>
              </MagneticButton>
            </div>
            <div data-intro="status" className="flex flex-col gap-1.5 pt-2">
              <p className="flex items-center gap-2.5 text-small text-ink">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-pill bg-success" />
                Open to full-time roles and freelance projects
              </p>
              <ProofLine proof={proof} />
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

/** "{n} projects · {n} technologies · A, B, C" from API data; hidden when there is none. */
function ProofLine({ proof }: { proof: HeroProof }) {
  if (!proof) return null;
  // Numbers sit in their own spans so HeroMotion can count them up (text-effects.ts → countUp).
  const count = (n: number, one: string, many: string) => (
    <>
      <span data-count>{n}</span> {n === 1 ? one : many}
    </>
  );
  const parts = [
    proof.projects > 0 && count(proof.projects, "project", "projects"),
    proof.technologies > 0 && count(proof.technologies, "technology", "technologies"),
    proof.stack.length > 0 && proof.stack.join(", "),
  ].filter(Boolean);
  if (!parts.length) return null;
  return (
    <p className="min-h-5 font-meta text-meta text-body" data-testid="hero-proof">
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && " · "}
          {part}
        </Fragment>
      ))}
    </p>
  );
}

