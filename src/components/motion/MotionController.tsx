"use client";
/**
 * Page motion (DESIGN.md §7, src/lib/motion/registry.ts). No animation library: CSS owns every
 * transition; this component only flips attributes, using observers instead of scroll listeners.
 *  - intro: adds html.motion-ready one frame after mount → [data-intro] steps transition in (CSS).
 *  - reveal: [data-reveal], [data-reveal=group] > [data-reveal-item] and [data-mask-reveal] get
 *    [data-revealed] once they enter the viewport (IntersectionObserver, unobserved afterwards).
 *  - ambient: [data-ambient] gets [data-visible] only while on screen; html[data-tab-hidden] pauses
 *    every CSS loop while the tab is hidden.
 *  - journey: while [data-journey] is near the viewport, the shared scheduler sets
 *    --journey-progress and [data-reached] from the scroll position (reverses with scroll).
 * Everything is torn down on route change and unmount. Reduced motion: nothing is hidden, no loop
 * runs, the rail is full.
 */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { subscribe, schedulerStats } from "@/lib/motion/scheduler";

const MOTION_OK = "(prefers-reduced-motion: no-preference)";

type Stats = { observers: number; listeners: number };
const live: Stats = { observers: 0, listeners: 0 };
if (typeof window !== "undefined")
  (window as unknown as { __motion?: object }).__motion = {
    stats: () => ({ ...live, scheduler: schedulerStats() }),
    pending: () => document.querySelectorAll("[data-reveal]:not([data-revealed]), [data-mask-reveal]:not([data-revealed])").length,
  };

function track<T extends { disconnect(): void }>(observer: T, list: (() => void)[]) {
  live.observers++;
  list.push(() => {
    observer.disconnect();
    live.observers--;
  });
  return observer;
}

function on(target: EventTarget, type: string, fn: EventListener, list: (() => void)[]) {
  target.addEventListener(type, fn);
  live.listeners++;
  list.push(() => {
    target.removeEventListener(type, fn);
    live.listeners--;
  });
}

function revealAll(root: ParentNode) {
  root
    .querySelectorAll<HTMLElement>("[data-reveal], [data-mask-reveal]")
    .forEach((el) => el.setAttribute("data-revealed", ""));
}

export function MotionController() {
  const pathname = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    const cleanups: (() => void)[] = [];
    const motion = window.matchMedia(MOTION_OK).matches;

    // Hidden tab: pause every CSS loop (and let JS loops check the attribute).
    const onVisibility = () => html.toggleAttribute("data-tab-hidden", document.hidden);
    onVisibility();
    on(document, "visibilitychange", onVisibility, cleanups);

    if (!motion) {
      html.classList.add("motion-ready");
      revealAll(document);
      document.querySelectorAll<HTMLElement>("[data-journey]").forEach((list) => {
        list.style.setProperty("--journey-progress", "1");
        list.querySelectorAll("[data-milestone]").forEach((m) => m.setAttribute("data-reached", ""));
      });
      return () => cleanups.forEach((fn) => fn());
    }

    // Intro: one frame after mount so the pre-hidden state has painted, then CSS transitions run.
    const introFrame = requestAnimationFrame(() => html.classList.add("motion-ready"));
    cleanups.push(() => cancelAnimationFrame(introFrame));

    // Ambient loops run only while visible (elements mounted later are picked up below).
    const ambient = track(
      new IntersectionObserver((entries) => {
        for (const entry of entries) entry.target.toggleAttribute("data-visible", entry.isIntersecting);
      }),
      cleanups,
    );
    const watched = new WeakSet<Element>();
    const observeAmbient = () =>
      document.querySelectorAll("[data-ambient]").forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        ambient.observe(el);
      });

    // Reveal once.
    const revealer = track(
      new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.setAttribute("data-revealed", "");
            observer.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -15% 0px" },
      ),
      cleanups,
    );
    const observeReveals = () => {
      document
        .querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed]), [data-mask-reveal]:not([data-revealed])")
        .forEach((el) => {
          if (el.dataset.reveal === "group")
            Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-reveal-item]")).forEach((child, i) =>
              child.style.setProperty("--i", String(Math.min(i, 6))),
            );
          revealer.observe(el);
        });
      document.querySelectorAll<HTMLElement>("[data-filter-swap]").forEach((list) =>
        list.querySelectorAll<HTMLElement>("[data-project]").forEach((child, i) => child.style.setProperty("--i", String(Math.min(i, 6)))),
      );
    };
    observeReveals();
    observeAmbient();
    // Content that arrives later (retry after an error, filter swaps) is observed too; it is never
    // left hidden because the observer reveals it as soon as it is on screen.
    const mutations = track(new MutationObserver(() => (observeReveals(), observeAmbient())), cleanups);
    mutations.observe(document.getElementById("main-content") ?? document.body, { childList: true, subtree: true });


    // Journey rail: subscribe to the scheduler only while a timeline is near the viewport.
    document.querySelectorAll<HTMLElement>("[data-journey]").forEach((list) => {
      let unsubscribe: (() => void) | null = null;
      const milestones = Array.from(list.querySelectorAll<HTMLElement>("[data-milestone]"));
      const update = ({ vh }: { vh: number }) => {
        const rect = list.getBoundingClientRect();
        const line = vh * 0.6; // the "reading line"
        const progress = Math.min(1, Math.max(0, (line - rect.top) / Math.max(1, rect.height)));
        list.style.setProperty("--journey-progress", progress.toFixed(4));
        for (const m of milestones) m.toggleAttribute("data-reached", m.getBoundingClientRect().top < line);
      };
      const gate = track(
        new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting && !unsubscribe) unsubscribe = subscribe(update);
            else if (!entry.isIntersecting && unsubscribe) {
              unsubscribe();
              unsubscribe = null;
            }
          },
          { rootMargin: "50% 0px 50% 0px" },
        ),
        cleanups,
      );
      gate.observe(list);
      cleanups.push(() => unsubscribe?.());
    });

    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);

  return null;
}
