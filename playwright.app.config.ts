import base from "./playwright.config";

/**
 * Same suite as playwright.config.ts, but only the production-build project ("app"): no second
 * `next dev` is started. Use it while a developer's own `next dev` is running in this folder (Next
 * refuses two dev servers for one project). Hydration warnings (dev-quality) need the full config.
 *   npx playwright test -c playwright.app.config.ts
 */
const config = {
  ...base,
  projects: base.projects?.filter((project) => project.name === "app"),
  webServer: Array.isArray(base.webServer)
    ? base.webServer.filter((server) => !String(server.command).includes("next dev"))
    : base.webServer,
};

export default config;
