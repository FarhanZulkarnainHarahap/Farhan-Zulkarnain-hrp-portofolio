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
  origins: [{ origin: new URL(origin).origin, localStorage: [{ name: MOTION_PREF_KEY, value: "reduce" }] }],
});

/** Empty storage state: full motion (the default every visitor gets). */
export const motionOn = { cookies: [], origins: [] };
