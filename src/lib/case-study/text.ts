/**
 * Display-only shaping of the case-study text that comes from the API (problem / solution /
 * result, features, tags). Nothing here adds content: it only finds the structure the author
 * already typed (blank-line paragraphs, one-item-per-line lists, emoji group headings in the
 * features list, category names inside the tags list).
 */

export type TextBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] };

const LIST_LINE_MAX = 140;

/**
 * Paragraphs are separated by blank lines. Inside a paragraph, three or more short lines (each a
 * line of its own in the admin form) read as a list; a line ending in ":" before them stays a
 * paragraph (the list's lead-in).
 */
export function richText(text: string | null | undefined): TextBlock[] {
  if (!text?.trim()) return [];
  const blocks: TextBlock[] = [];
  const push = (block: TextBlock) => {
    const last = blocks.at(-1);
    if (block.kind === "list" && last?.kind === "list") last.items.push(...block.items);
    else blocks.push(block);
  };
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    const lead = lines[0].endsWith(":") && lines.length > 1 ? lines.shift()! : null;
    if (lead) push({ kind: "p", text: lead });
    const listy = lines.length >= 3 && lines.every((line) => line.length <= LIST_LINE_MAX);
    // Fewer than three lines, or long ones: sentences of one paragraph.
    push(listy ? { kind: "list", items: lines.map(stripBullet) } : { kind: "p", text: lines.join(" ") });
  }
  return blocks;
}

const stripBullet = (line: string) => line.replace(/^([-*•·–]|\d+[.)])\s+/, "").replace(/\.$/, "");

/** "First sentence." + the rest, for a statement-style opening. */
export function splitLead(text: string) {
  const match = text.match(/^(.{24,260}?[.!?])\s+(?=[A-Z0-9"“(])/);
  return match ? { lead: match[1], rest: text.slice(match[0].length).trim() } : { lead: text, rest: "" };
}

// ── Features ─────────────────────────────────────────────────────────────────────────────────

const PICTO = /^[\p{Extended_Pictographic}‍️⃣\s]+/u;
const isHeading = (value: string) => PICTO.test(value) && value.replace(PICTO, "").trim().length > 0;
const cleanHeading = (value: string) => value.replace(PICTO, "").trim();

export type FeatureGroup = { title: string | null; items: string[] };

/**
 * Features as the author grouped them. Items that start with an emoji ("🛒 Point of Sale") are
 * group headings. Short all-caps fragments right after an item ("PDF", "DOCX", "CSV and text")
 * are the rest of that item, split by commas on the way into the API, and are joined back.
 */
export function featureGroups(features: string[]): FeatureGroup[] {
  const groups: FeatureGroup[] = [];
  let current: FeatureGroup = { title: null, items: [] };
  for (const raw of features) {
    const feature = raw.trim();
    if (!feature) continue;
    if (isHeading(feature)) {
      if (current.items.length) groups.push(current);
      current = { title: cleanHeading(feature), items: [] };
      continue;
    }
    const last = current.items.length - 1;
    if (last >= 0 && isFragment(feature)) current.items[last] += `, ${feature}`;
    else current.items.push(feature);
  }
  if (current.items.length) groups.push(current);
  return groups;
}

/** "PDF", "DOCX", "CSV and text": a bare format name (plus an "and …" tail), not a feature. */
const isFragment = (value: string) => /^[A-Z0-9]{2,5}( (and|or) [a-z]+)?$/.test(value);

// ── Stack ────────────────────────────────────────────────────────────────────────────────────

export type StackGroup = { label: string; items: string[] };

const HEADINGS = new Map<string, string>(
  [
    ["frontend", "Frontend"],
    ["front-end", "Frontend"],
    ["backend", "Backend"],
    ["back-end", "Backend"],
    ["database", "Database"],
    ["databases", "Database"],
    ["deployment", "Infrastructure"],
    ["devops", "Infrastructure"],
    ["infrastructure", "Infrastructure"],
    ["services & integration", "Integrations"],
    ["services & integrations", "Integrations"],
    ["integration", "Integrations"],
    ["integrations", "Integrations"],
    ["tools", "Tooling"],
    ["testing", "Testing & automation"],
    ["ai", "AI"],
    ["mobile", "Mobile"],
  ] as const,
);

/** Order of the categories, and the keywords that place a technology in one (first match wins). */
const RULES: [label: string, test: RegExp][] = [
  ["AI", /\b(ai sdk|openai|claude|gemini|llm|langchain|anthropic|gpt|ollama)\b/i],
  ["Testing & automation", /\b(playwright|puppeteer|selenium|vitest|jest|cypress|testing library)\b/i],
  ["Database", /\b(postgres(ql)?|mysql|mongo(db)?|prisma|redis|sqlite|supabase|drizzle|indexeddb|dexie|firebase)\b/i],
  ["Integrations", /\b(google|sheets|cloudinary|stripe|midtrans|resend|airtable|notion|zapier|webhooks?|twilio|xendit|paypal)\b/i],
  ["Infrastructure", /\b(docker|vercel|vps|aws|gcp|azure|nginx|github|gitlab|ci|railway|render|cloudflare|netlify|kubernetes)\b/i],
  ["Frontend", /\b(next(\.js)?|react|vue|nuxt|svelte|angular|tailwind|tanstack|zustand|redux|framer|gsap|html|css|shadcn|radix|recharts|hook form|zxing|exceljs|lucide|motion)\b/i],
  ["Backend", /\b(express|nest(\.js)?|node(\.js)?|bun(\.js)?|fastify|hono|rest|graphql|socket\.io|jwt|auth|authentication|csrf|zod|pdf)\b/i],
  ["Languages", /^(typescript|javascript|python|go|rust|java|php|c#|c\+\+|c)$/i],
];
const ORDER = [
  "Frontend",
  "Backend",
  "Database",
  "AI",
  "Testing & automation",
  "Integrations",
  "Infrastructure",
  "Mobile",
  "Languages",
  "Tooling",
  "Other",
];

/**
 * Tags the API split at commas inside parentheses ("Vercel AI SDK (Claude", "OpenAI",
 * "Gemini)") are joined back into one technology.
 */
export function joinTagFragments(tags: string[]) {
  const result: string[] = [];
  let open: string | null = null;
  for (const raw of tags) {
    const tag = raw.trim();
    if (!tag) continue;
    if (open !== null) {
      open += `, ${tag}`;
      if (tag.includes(")")) {
        result.push(open);
        open = null;
      }
    } else if (tag.includes("(") && !tag.includes(")")) open = tag;
    else result.push(tag);
  }
  if (open !== null) result.push(open);
  return result;
}

/**
 * Technologies grouped by category. When the author already put category names in the tags
 * ("Frontend", "Backend", …) those groups are kept as written; otherwise each technology is
 * placed by name. Duplicates inside a group are dropped.
 */
export function stackGroups(tags: string[]): StackGroup[] {
  const headed = tags.filter((tag) => HEADINGS.has(tag.trim().toLowerCase())).length >= 2;
  const groups = new Map<string, string[]>();
  const add = (label: string, item: string) => {
    const list = groups.get(label) ?? [];
    if (!list.some((existing) => existing.toLowerCase() === item.toLowerCase())) list.push(item);
    groups.set(label, list);
  };
  if (headed) {
    let label = "Other";
    for (const tag of tags) {
      const heading = HEADINGS.get(tag.trim().toLowerCase());
      if (heading) label = heading;
      else add(label, tag);
    }
  } else {
    for (const tag of tags) add(RULES.find(([, test]) => test.test(tag))?.[0] ?? "Other", tag);
  }
  return [...groups.entries()]
    .filter(([, items]) => items.length)
    .sort(([a], [b]) => (headed ? 0 : rank(a) - rank(b)))
    .map(([label, items]) => ({ label, items }));
}

const rank = (label: string) => {
  const index = ORDER.indexOf(label);
  return index === -1 ? ORDER.length : index;
};
