"use client";
import { useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { motionAllowed } from "@/lib/motion/config";
import { afterPlacement } from "@/lib/motion/presets";
import { journeyRail } from "@/lib/motion/timelines";

/**
 * Wires a `.journey` list to the scroll (lib/motion/timelines.ts → journeyRail). [data-rail] turns
 * on the CSS that dims unreached milestones and clips their dates, so nothing is ever dimmed unless
 * the scroll choreography is actually running. Reduced motion: every milestone is shown as reached.
 * `key` changes when the milestones change (retry, new data): the rail is rebuilt.
 */
export function useJourneyRail<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);
  useGSAP(
    (_, contextSafe) => {
      const list = ref.current;
      if (!list) return;
      if (!motionAllowed()) {
        list.querySelectorAll("[data-milestone]").forEach((m) => m.setAttribute("data-reached", ""));
        return;
      }
      // The starting state (milestones already above the line) is measured once the page has been
      // scrolled into place (see afterPlacement).
      const cancel = afterPlacement(contextSafe, () => {
        list.setAttribute("data-rail", "");
        journeyRail(list);
      });
      return () => {
        cancel();
        list.removeAttribute("data-rail");
      };
    },
    { dependencies: [key], revertOnUpdate: true },
  );
  return ref;
}
