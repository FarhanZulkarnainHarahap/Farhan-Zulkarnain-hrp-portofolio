"use client";
import { useEffect, useState } from "react";
import { AmbientMotion } from "@/components/motion/AmbientMotion";
import { InteractiveCard } from "@/components/motion/InteractiveCard";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { buttonClasses } from "@/components/ui/button";

/** Live engine counters + one sample of every motion primitive (development only). */
export function MotionHarness() {
  const [stats, setStats] = useState("");
  useEffect(() => {
    const id = setInterval(() => {
      const m = window.__motion;
      setStats(
        JSON.stringify(
          m
            ? { tier: m.tier(), lenis: m.lenis(), triggers: m.triggers(), activeTweens: m.activeTweens(), tabHidden: document.documentElement.hasAttribute("data-tab-hidden") }
            : "MotionProvider not mounted",
          null,
          2,
        ),
      );
    }, 500);
    return () => clearInterval(id);
  }, []);
  return (
    <section className="grid gap-10 md:grid-cols-2">
      <pre data-testid="harness-stats" className="rounded-(--card-radius) border border-hairline bg-surface p-4 font-meta text-meta text-body">{stats}</pre>
      <div className="relative flex flex-col gap-8">
        <AmbientMotion variant="pulse" className="absolute inset-0" />
        <RevealText as="h2" variant="words" className="font-heading text-headline text-ink">Words reveal sample</RevealText>
        <Reveal variant="tilt" stagger className="flex gap-3">
          <span className="rounded-pill border border-hairline px-3 py-1">tilt</span>
          <span className="rounded-pill border border-hairline px-3 py-1">stagger</span>
        </Reveal>
        <MagneticButton>
          <a href="#" className={buttonClasses({ variant: "cta" })}>Magnetic</a>
        </MagneticButton>
        <InteractiveCard className="rounded-(--card-radius) border border-hairline bg-surface p-8">
          <p className="text-ink">Interactive card: lift, tilt, glow</p>
        </InteractiveCard>
      </div>
    </section>
  );
}
