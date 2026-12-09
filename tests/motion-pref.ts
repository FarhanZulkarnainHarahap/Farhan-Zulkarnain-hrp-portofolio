/**
 * The site's own motion preference for tests (lib/motion/config.ts → MOTION_PREF_KEY). The public
 * site ignores the OS prefers-reduced-motion setting, so the quiet, deterministic state the suite
 * runs in by default comes from the stored "Reduce motion" choice instead. The dashboard still
 * follows the OS setting, which is why the configs keep reducedMotion: "reduce" as well.
 */
export const MOTION_PREF_KEY = "site-motion";

/** Storage state with "Reduce motion" chosen, for the given origin (the test's baseURL). */
export const motionReduced = (origin = "http://localhost:3101") => ({
  cookies: [],
  origins: [{ origin: new URL(origin).origin, localStorage: [{ name: MOTION_PREF_KEY, value: "reduce" }, INTRO_SEEN] }],
});

/** The site intro counts as just played (lib/motion/intro.ts → INTRO_KEY), so it stays away. */
export const INTRO_SEEN = { name: "site-intro", value: "9999999999999" };

/**
 * Full motion (the default every visitor gets), without the site intro, so tests start on the
 * page itself; tests/intro.spec.ts covers the intro with empty storage.
 */
export const motionOn = {
  cookies: [],
  origins: ["http://localhost:3101", "http://localhost:3102"].map((origin) => ({ origin, localStorage: [INTRO_SEEN] })),
};
