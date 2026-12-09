"use client";
/**
 * Site intro: a logo sting (docs/SECTION_ANIMATION_MAP.md → "Site intro").
 *
 * On the first public page of a visit, the logo builds itself like the opening of an ad: the
 * cream swoosh and then the gold one sweep in, the star pops with a sparkle, the name tracks in
 * from the centre, the gold tagline rules extend and the roles rise, a light sweep crosses the
 * logo and the star glints again. Then the logo lifts away and the dark screen splits open onto
 * the page, whose own entrance (hero / page header) starts at that moment (lib/motion/intro.ts).
 * About 3.4 s; any key, press, wheel or touch skips it.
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
import { BrandMark } from "./BrandMark";
import { profile } from "@/lib/site";

/** The tagline of the owner's logo artwork. */
const ROLES = ["Full-Stack Developer", "Data Entry Specialist"] as const;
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

  // Words stay whole (they wrap as words on narrow screens). Each letter carries its signed
  // distance from the middle letter (--o, where it starts) and its absolute distance (--d, when).
  const middle = (profile.name.replace(/\s+/g, "").length - 1) / 2;
  let index = 0;
  const words = profile.name.split(" ").map((word) =>
    Array.from(word, (ch) => ({ ch, o: index - middle, key: index++ })),
  );
  return (
    <div ref={root} className="site-intro" aria-hidden="true">
      <div className="site-intro__panel site-intro__panel--top" />
      <div className="site-intro__panel site-intro__panel--bottom" />
      <span className="site-intro__glow" />
      <span className="site-intro__seam" />
      <div className="site-intro__logo">
        <span className="site-intro__mark">
          <span className="site-intro__layer site-intro__layer--wipe site-intro__layer--cream">
            <span className="site-intro__wipe">
              <BrandMark id="intro-cream" parts={["cream"]} />
            </span>
          </span>
          <span className="site-intro__layer site-intro__layer--wipe site-intro__layer--gold">
            <span className="site-intro__wipe">
              <BrandMark id="intro-gold" parts={["gold"]} />
            </span>
          </span>
          <span className="site-intro__layer site-intro__layer--star">
            <BrandMark id="intro-star" parts={["star"]} />
          </span>
          <span className="site-intro__flare" />
        </span>
        <span className="site-intro__name">
          {words.map((word, w) => (
            <span key={w} className="site-intro__word">
              {word.map(({ ch, o, key }) => (
                <span key={key} className="site-intro__char" style={{ "--o": o, "--d": Math.abs(o) } as CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </span>
        <span className="site-intro__tagline">
          <span className="site-intro__rule" />
          <span className="site-intro__role">{ROLES[0]}</span>
          <span className="site-intro__dot" />
          <span className="site-intro__role">{ROLES[1]}</span>
          <span className="site-intro__rule" />
        </span>
        <span className="site-intro__sheen" />
      </div>
    </div>
  );
}
