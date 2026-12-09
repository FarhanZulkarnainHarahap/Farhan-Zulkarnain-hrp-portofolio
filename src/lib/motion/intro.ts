/**
 * Site intro hand-off (components/site/SiteIntro.tsx, docs/SECTION_ANIMATION_MAP.md → "Site intro").
 *
 * The intro is pure CSS: the head script (app/layout.tsx) adds <html class="intro-playing"> before
 * first paint on the first public page of a visit, and the overlay's keyframes start with that
 * paint, on the compositor, independent of hydration. Page entrances (hero, standalone pages)
 * must wait until the overlay opens; they register here and are played at that moment:
 *  - when the panels start opening (SiteIntro hears the animation start), or
 *  - at once when the visitor skips it (any key, press, wheel or touch), or
 *  - at the latest after OPEN_FALLBACK_MS (an entrance must never wait for an intro that is not
 *    running, e.g. if SiteIntro failed to mount).
 */
export const INTRO_KEY = "site-intro";
/** The intro plays again only when the last one was longer ago than this (one per visit). */
export const INTRO_REPLAY_MS = 30 * 60 * 1000;
/** Public pages only (the dashboard, auth and dev pages have no site frame). */
export const INTRO_EXCLUDED = "^/(dashboard|auth|admin|dev)(/|$)";
const OPEN_FALLBACK_MS = 3000;

let opened = false;
let fallback = 0;
const waiting: Array<() => void> = [];

/** The overlay is up and has not opened yet. */
export function introPlaying() {
  return typeof document !== "undefined" && !opened && document.documentElement.classList.contains("intro-playing");
}

/** Run `fn` when the intro opens (at once when there is none). Returns a cancel function. */
export function onIntroOpen(fn: () => void) {
  if (!introPlaying()) {
    fn();
    return () => {};
  }
  waiting.push(fn);
  if (!fallback) fallback = window.setTimeout(markIntroOpen, OPEN_FALLBACK_MS);
  return () => {
    const i = waiting.indexOf(fn);
    if (i >= 0) waiting.splice(i, 1);
  };
}

/** The panels are opening (or the intro was skipped): start whatever waited. */
export function markIntroOpen() {
  if (opened) return;
  opened = true;
  window.clearTimeout(fallback);
  waiting.splice(0).forEach((fn) => fn());
}
