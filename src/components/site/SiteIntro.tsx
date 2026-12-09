"use client";
/**
 * Site intro: "lights on at the desk" (docs/SECTION_ANIMATION_MAP.md → "Site intro").
 *
 * On the first public page of a visit, a dark screen holds the monogram above the middle (its
 * frame draws itself, F and Z rise) and the name and role below it (letters rise in a cascade).
 * A hairline seam draws across the middle, a warm lamp glow blooms from it, and the screen splits
 * open along it: the top half carries the monogram up, the bottom half carries the name down,
 * onto the page, whose own entrance (hero / page header) starts at that moment
 * (lib/motion/intro.ts). About 2.6 s; any key, press, wheel or touch skips it.
 *
 * Everything moves in CSS (globals.css → "Site intro"), started by the class the head script sets
 * before first paint, so it runs on the compositor while the page hydrates and never waits for
 * JavaScript. This component only hands off to the entrances, handles the skip and removes the
 * overlay at the end. Without JavaScript, under the site's "Reduce motion" choice, on a return
 * within 30 minutes, or on dashboard/auth pages, the class is never set and nothing is shown.
 * Decorative: aria-hidden, nothing focusable; the page underneath is the content.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { markIntroOpen } from "@/lib/motion/intro";
import { profile } from "@/lib/site";

const ROLE = "Full Stack Web Developer";
const SKIP_EVENTS = ["keydown", "pointerdown", "wheel", "touchstart"] as const;

export function SiteIntro() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = root.current;
    const panel = el?.querySelector<HTMLElement>(".site-intro__panel--top");
    if (!el || !panel || !html.classList.contains("intro-playing")) return;

    let done = false;
    let skipTimer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      markIntroOpen();
      html.classList.remove("intro-playing", "intro-skip");
      detach();
    };
    const onStart = (event: AnimationEvent) => {
      if (event.animationName === "intro-panel-up") markIntroOpen();
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.animationName === "intro-panel-up") finish();
    };
    const skip = () => {
      if (done || html.classList.contains("intro-skip")) return;
      html.classList.add("intro-skip"); // quick fade (globals.css)
      markIntroOpen();
      skipTimer = window.setTimeout(finish, 320);
    };
    const detach = () => {
      panel.removeEventListener("animationstart", onStart);
      panel.removeEventListener("animationend", onEnd);
      SKIP_EVENTS.forEach((type) => window.removeEventListener(type, skip));
    };

    panel.addEventListener("animationstart", onStart);
    panel.addEventListener("animationend", onEnd);
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, skip, { passive: true }));

    // Hydration can land after the panels began to open (slow devices): catch up at once.
    const opening = panel.getAnimations().find((a) => (a as CSSAnimation).animationName === "intro-panel-up");
    if (opening) {
      const delay = Number(opening.effect?.getTiming().delay ?? 0);
      const now = Number(opening.currentTime ?? 0);
      if (opening.playState === "finished") finish();
      else if (now >= delay) markIntroOpen();
    }

    return () => {
      window.clearTimeout(skipTimer);
      detach();
    };
  }, []);

  // Words stay whole (they wrap as words on narrow screens); letters carry a running index.
  let index = 0;
  const words = profile.name.split(" ").map((word) => Array.from(word, (ch) => ({ ch, i: index++ })));
  return (
    <div ref={root} className="site-intro" aria-hidden="true">
      <div className="site-intro__panel site-intro__panel--top">
        <span className="site-intro__half">
          <span className="site-intro__mark">
            <svg className="site-intro__frame" viewBox="0 0 64 64" fill="none">
              <rect x="1" y="1" width="62" height="62" rx="13" pathLength="1" />
            </svg>
            <span className="site-intro__letter" style={{ "--i": 0 } as CSSProperties}>
              F
            </span>
            <span className="site-intro__letter" style={{ "--i": 1 } as CSSProperties}>
              Z
            </span>
          </span>
        </span>
      </div>
      <div className="site-intro__panel site-intro__panel--bottom">
        <span className="site-intro__half">
          <span className="site-intro__name">
            {words.map((word, w) => (
              <span key={w} className="site-intro__word">
                {word.map(({ ch, i }) => (
                  <span key={i} className="site-intro__char" style={{ "--i": i } as CSSProperties}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </span>
          <span className="site-intro__role">{ROLE}</span>
        </span>
      </div>
      <span className="site-intro__glow" />
      <span className="site-intro__seam" />
    </div>
  );
}
