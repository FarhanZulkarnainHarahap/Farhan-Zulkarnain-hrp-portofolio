/**
 * Optional case-study extras per project, keyed by the project slug (/projects/<slug>).
 *
 * The API stays the source of the case study (title, description, problem/solution/result,
 * features, tags, cover image). This file only adds what the API has no field for yet: extra
 * screenshots, a role line, a "How it works" flow, engineering highlights and outcome tiles.
 * Every field is optional and every section that uses it is hidden when it is missing, so a
 * project without an entry here still renders a complete page.
 *
 * Rules: rephrase only what the project's own API text says (no invented features, clients or
 * numbers). Screenshots are real captures of the product; put them in
 * public/projects/<slug>/ and give their pixel size so the frame is locked before they load.
 *
 * Adding screenshots for a project:
 *   media: [
 *     { src: "/projects/<slug>/dashboard.webp", width: 2400, height: 1500,
 *       alt: "What the screenshot shows", caption: "Short caption", kind: "screen" },
 *     { src: "/projects/<slug>/phone.webp", width: 780, height: 1688, alt: "…", kind: "mobile" },
 *   ]
 * Cloudinary URLs work too (their size is measured on the server when width/height are left out).
 */
import type { ProjectMedia } from "@/lib/case-study/media";

export type CaseStep = { title: string; detail: string };
export type CaseHighlight = { title: string; detail: string };

export type CaseStudyExtras = {
  /** Role on the project, e.g. "Full-stack developer". */
  role?: string;
  /** Caption for the API cover image. */
  coverCaption?: string;
  /** Screenshots after the cover, in display order. */
  media?: ProjectMedia[];
  /** "How it works": the product flow, 3 to 7 steps. */
  workflow?: CaseStep[];
  /** Engineering highlights: the technical work behind the interface. */
  highlights?: CaseHighlight[];
  /** Short outcome tiles shown with the Result chapter. */
  outcomes?: string[];
};

export const caseStudies: Record<string, CaseStudyExtras> = {
  "nexxus-data-entry": {
    role: "Full-stack developer",
    coverCaption: "Workspace: input panel and the Excel-like data grid",
    media: [
      {
        src: "/projects/nexxus-data-entry/sign-in.webp",
        width: 1600,
        height: 1200,
        alt: "Nexxus Data Entry sign-in card with email, password and Google sign-in",
        caption: "Sign-in with email or Google",
        kind: "detail",
      },
      {
        src: "/projects/nexxus-data-entry/sign-in-mobile.webp",
        width: 780,
        height: 1688,
        alt: "Nexxus Data Entry sign-in screen on a phone",
        caption: "The same flow on a phone",
        kind: "mobile",
      },
    ],
    workflow: [
      { title: "Upload", detail: "Photos, PDF, DOCX, XLSX, CSV or plain text." },
      { title: "AI extraction", detail: "An AI model puts the data into the right sheets and columns." },
      { title: "Review & edit", detail: "An Excel-like grid with multi-sheet tables." },
      { title: "Map fields", detail: "AI-assisted mapping to the destination's fields." },
      {
        title: "Send or automate",
        detail: "Sheets, Airtable, Notion, REST, webhooks, or the browser worker for web forms.",
      },
      { title: "Delivery history", detail: "Every send tracked, retryable and audit-logged." },
    ],
    highlights: [
      {
        title: "Multi-format AI extraction",
        detail:
          "Images, PDF, DOCX, XLSX, CSV and plain text are extracted into the right sheets and columns of an editable grid.",
      },
      {
        title: "Multi-provider AI",
        detail: "Built on the Vercel AI SDK with Claude, OpenAI and Gemini.",
      },
      {
        title: "Delivery engine",
        detail:
          "Field mapping, retries, idempotency and a full delivery history for Google Sheets, Airtable, Notion, REST APIs and Zapier/Make/n8n webhooks.",
      },
      {
        title: "Browser worker",
        detail:
          "For systems without an API, a Playwright worker (local or in Docker on a VPS) fills website forms row by row from a saved recipe.",
      },
      {
        title: "Human in the loop",
        detail:
          "Stop-before-submit approval, CAPTCHA/OTP hand-off to the user, and blocked dangerous actions.",
      },
      {
        title: "Security by default",
        detail:
          "AES-256-GCM encrypted credentials, a domain allowlist, rate limiting, SSRF protection and an audit log.",
      },
    ],
    outcomes: [
      "Production SaaS on Vercel",
      "Cloud worker on a VPS",
      "Every send tracked, retryable and audit-logged",
      "5-language interface",
      "Google sign-in",
      "Credit wallet with online payments",
      "Admin panel",
    ],
  },
};
