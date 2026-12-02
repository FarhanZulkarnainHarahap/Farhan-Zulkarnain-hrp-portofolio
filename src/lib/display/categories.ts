/**
 * Project categories for the All / Full Stack / Data Entry filter (DESIGN.md §5). Derived only from
 * fields the API already stores (title, caseType, tags); nothing is invented. A project can belong
 * to both categories (for example a full-stack app built for data-entry workflows).
 */
import type { Project } from "@/services/api";

export type CategoryId = "all" | "full-stack" | "data-entry";

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "full-stack", label: "Full Stack" },
  { id: "data-entry", label: "Data Entry" },
];

// Not "excel": an export library (ExcelJS) in a POS stack is not data-entry work.
const DATA = /data[\s-]?entry|spreadsheet|google sheets|data (cleaning|validation|processing)|\bocr\b/i;
const FRONT = /next\.?js|react|vue|svelte|angular|tailwind|frontend/i;
const BACK = /node|express|nest|prisma|postgres|mongo|supabase|rest api|backend|bun/i;

function fields(project: Pick<Project, "title" | "caseType" | "tags">) {
  return [project.title, project.caseType ?? "", ...(project.tags ?? [])];
}

export function isDataEntry(project: Pick<Project, "title" | "caseType" | "tags">) {
  return fields(project).some((value) => DATA.test(value));
}

/** Full stack = the stored stack names both a frontend and a backend technology. */
export function isFullStack(project: Pick<Project, "title" | "caseType" | "tags">) {
  const values = fields(project);
  return values.some((v) => FRONT.test(v)) && values.some((v) => BACK.test(v));
}

export function projectCategories(project: Pick<Project, "title" | "caseType" | "tags">) {
  const result: Exclude<CategoryId, "all">[] = [];
  if (isFullStack(project)) result.push("full-stack");
  if (isDataEntry(project)) result.push("data-entry");
  return result;
}

export function inCategory(project: Project, category: CategoryId) {
  return category === "all" || projectCategories(project).includes(category);
}

export function parseCategory(value: string | null | undefined): CategoryId {
  return value === "full-stack" || value === "data-entry" ? value : "all";
}
