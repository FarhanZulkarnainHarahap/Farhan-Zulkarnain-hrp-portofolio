import { notFound } from "next/navigation";
import { MOTION_REGISTRY } from "@/lib/motion/registry";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { MotionHarness } from "./MotionHarness";

export const metadata = { robots: { index: false, follow: false }, title: "Motion harness (dev)" };

/**
 * Development-only interaction harness (Phase 04): the animation registry plus live engine
 * counters and controls to exercise idle, hover, focus, press, rapid input, resize and hidden-tab
 * behaviour. Production builds answer 404.
 */
export default function MotionDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="main-content" className="site-frame site-scheme mx-auto flex max-w-wide flex-col gap-10 px-gutter py-16">
      <h1 className="font-heading text-display-lg text-ink">Motion harness</h1>
      <MotionProvider>
        <MotionHarness />
      </MotionProvider>
      <table className="w-full border-collapse text-left text-small text-body">
        <caption className="mb-4 text-left font-heading text-title text-ink">Registry ({MOTION_REGISTRY.length})</caption>
        <thead>
          <tr className="border-b border-hairline text-ink">
            {["id", "trigger", "target", "timing", "owner", "interruption", "cleanup", "reduced"].map((h) => (
              <th key={h} className="p-2 align-bottom font-meta text-label uppercase">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MOTION_REGISTRY.map((m) => (
            <tr key={m.id} className="border-b border-hairline align-top">
              <td className="p-2 font-meta text-ink">{m.id}</td>
              <td className="p-2">{m.trigger}</td>
              <td className="p-2">{m.target}</td>
              <td className="p-2">{m.timing}</td>
              <td className="p-2">{m.owner}</td>
              <td className="p-2">{m.interruption}</td>
              <td className="p-2">{m.cleanup}</td>
              <td className="p-2">{m.reduced}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
