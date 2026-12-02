"use client";
import { useEffect, useState } from "react";
import { ContactDesk } from "@/components/home/contact/ContactDesk";
import { MotionController } from "@/components/motion/MotionController";
import { schedulerStats } from "@/lib/motion/scheduler";

/** Live counters + a sample of every primitive (reveal, mask, ambient loop, toggle). */
export function MotionHarness() {
  const [stats, setStats] = useState<string>("");
  useEffect(() => {
    const id = setInterval(() => {
      const motion = (window as unknown as { __motion?: { stats: () => object } }).__motion;
      setStats(JSON.stringify({ ...(motion?.stats() ?? {}), scheduler: schedulerStats(), tabHidden: document.documentElement.hasAttribute("data-tab-hidden") }, null, 2));
    }, 500);
    return () => clearInterval(id);
  }, []);
  return (
    <section className="grid gap-8 md:grid-cols-2">
      <pre data-testid="harness-stats" className="rounded-(--card-radius) border border-hairline bg-surface p-4 font-meta text-meta text-body">{stats}</pre>
      <div className="flex flex-col gap-6">
        <h2 data-mask-reveal className="font-heading text-headline text-ink">
          <span className="mask-line"><span>Mask reveal sample</span></span>
        </h2>
        <p data-reveal className="text-body">Reveal sample (once, on intersection).</p>
        <ContactDesk formSelector="#none" />
      </div>
      <MotionController />
    </section>
  );
}
