"use client";
import Modal from "@/components/admin/Modal";

import { useState, useEffect, useMemo } from "react";
import {
  LuArrowLeft,
  LuSave,
  LuType,
  LuLayers,
  LuLoader,
  LuShieldCheck,
  LuCircleCheck,
  LuArrowRight,
  LuX,
  LuChevronDown,
} from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Import all icon libraries
import { skillIcons } from "@/lib/skill-icons";
import { apiFetch } from "@/lib/api-client";
import { resolveSkillIconKey } from "@/lib/skill-icon-resolver";

type SkillCategory = "FRONTEND" | "BACKEND" | "TOOLS" | "OTHERS";

const CATEGORY_OPTIONS: ReadonlyArray<{
  value: SkillCategory;
  label: string;
}> = [
  { value: "FRONTEND", label: "Frontend" },
  { value: "BACKEND", label: "Backend" },
  { value: "TOOLS", label: "Tools" },
  { value: "OTHERS", label: "Other / Auto-detect" },
];

export default function ManageSkillPage() {
  const router = useRouter();
  const [skillName, setSkillName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("FRONTEND");
  const [loading, setLoading] = useState(false);
  const [createdSkill, setCreatedSkill] = useState<{
    name: string;
    category: string;
  } | null>(null);

  const allIcons = skillIcons;

  const detectedIcon = useMemo(() => {
    if (!skillName) return "";
    return resolveSkillIconKey(skillName, allIcons);
  }, [skillName, allIcons]);

  useEffect(() => {
    if (!createdSkill) return;

    const closeModal = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCreatedSkill(null);
    };

    window.addEventListener("keydown", closeModal);
    return () => window.removeEventListener("keydown", closeModal);
  }, [createdSkill]);

  const goToSkillList = () => {
    router.push("/admin/skill");
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName) return alert("Skill name is required!");

    setLoading(true);
    try {
      const response = await apiFetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: skillName,
          iconName: detectedIcon || skillName,
          category: category,
        }),
      });

      const result = await response.json();
      if (response.ok && result.success) {
        setCreatedSkill({ name: skillName, category });
      } else {
        alert("Failed: " + result.error);
      }
    } catch {
      alert("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const DetectedIcon = detectedIcon ? allIcons[detectedIcon] : undefined;

  return (
    <div className="mx-auto max-w-2xl">
      {createdSkill && (
        <Modal
          label="Skill created"
          onClose={() => setCreatedSkill(null)}
          busy={false}
        >
          <div className="dash-result">
            <button
              type="button"
              onClick={() => setCreatedSkill(null)}
              aria-label="Close modal"
              className="icon-button"
            >
              <LuX size={18} aria-hidden="true" />
            </button>
            <div className="dash-result-icon">
              <LuCircleCheck size={28} aria-hidden="true" />
            </div>
            <h2 id="skill-success-title">Skill added</h2>
            <p>
              <strong className="text-[var(--text)]">{createdSkill.name}</strong> was added to{" "}
              <strong className="text-[var(--text)]">{createdSkill.category}</strong>.
            </p>
            <button type="button" onClick={goToSkillList} className="button block">
              View Skill List
              <LuArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </Modal>
      )}

      <Link href="/admin/skill" className="dash-back">
        <LuArrowLeft size={18} aria-hidden="true" />
        All skills
      </Link>
      <div className="admin-page-heading mt-2">
        <div>
          <h1>Add skill</h1>
          <p>Type the technology name; the icon is picked automatically.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="dash-panel dash-stack !gap-6">
        <div className="flex items-center gap-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--background)] p-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--section)]">
            {DetectedIcon ? (
              <DetectedIcon className="text-[var(--text)]" size={28} aria-hidden="true" />
            ) : (
              <LuShieldCheck className="text-[var(--subtle)]" size={28} aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--text)]">Icon preview</p>
            <p className="text-sm" aria-live="polite">
              {detectedIcon ? `Matched: ${detectedIcon}` : "Start typing to find a matching icon."}
            </p>
          </div>
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="skill-name">
            Skill name
          </label>
          <div className="dash-input-wrap">
            <LuType size={18} aria-hidden="true" />
            <input
              id="skill-name"
              type="text"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Example: Next.js, Laravel, Docker..."
              className="dash-input lg"
              required
            />
          </div>
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="skill-category">
            Category
          </label>
          <div className="dash-input-wrap">
            <LuLayers size={18} aria-hidden="true" />
            <select
              id="skill-category"
              name="category"
              value={category}
              onChange={(event) => setCategory(event.target.value as SkillCategory)}
              required
              aria-describedby="skill-category-hint"
              className="dash-input"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <LuChevronDown size={18} aria-hidden="true" className="trailing" />
          </div>
          <p className="dash-hint" id="skill-category-hint">
            Skills saved earlier as Database or UI/UX are still recognised from their name.
          </p>
        </div>

        <button type="submit" disabled={loading} className="button cta block">
          {loading ? (
            <LuLoader className="animate-spin" size={18} aria-hidden="true" />
          ) : (
            <LuSave size={18} aria-hidden="true" />
          )}
          {loading ? "Saving…" : "Publish skill"}
        </button>
      </form>
    </div>
  );
}
