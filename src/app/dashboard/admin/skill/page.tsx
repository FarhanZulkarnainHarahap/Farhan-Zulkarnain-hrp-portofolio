"use client";
import { useConfirm } from "@/components/admin/Confirmation";

import { useCallback, useEffect, useMemo, useState } from "react";
import { skillIcons } from "@/lib/skill-icons";
import { LuPlus, LuTrash2, LuSearch, LuLoader, LuShieldCheck } from "react-icons/lu";
import Link from "next/link";

// Import icon libraries
import { apiFetch } from "@/lib/api-client";
import { resolveSkillIconKey } from "@/lib/skill-icon-resolver";

interface Skill {
  id: string;
  name: string;
  iconName: string;
}

const DynamicIcon = ({ name }: { name: string }) => {
  const allIcons = skillIcons;

  if (allIcons[name]) {
    const Icon = allIcons[name];
    return <Icon className="w-full h-full" />;
  }

  const foundKey = resolveSkillIconKey(name, allIcons);

  if (foundKey) {
    const Icon = allIcons[foundKey];
    return <Icon className="w-full h-full" />;
  }

  return <LuShieldCheck className="w-full h-full text-[var(--subtle)]" aria-hidden="true" />;
};
export default function SkillPage() {
  const confirm = useConfirm();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchSkills = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await apiFetch("/api/skills", {
        cache: "no-store",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to load collection");
      const result = await response.json();
      if (result.success === false)
        throw new Error("Unable to load collection");
      const data = Array.isArray(result) ? result : result.data;
      if (Array.isArray(data)) setSkills(data);
    } catch (error) {
      setLoadError("Unable to load this collection. Please retry.");
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchSkills();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchSkills]);

  const handleDelete = async (id: string, name: string) => {
    if (!(await confirm(`Are you sure you want to delete the ${name} skill?`)))
      return;

    setDeletingId(id);
    try {
      const response = await apiFetch(`/api/skills/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (response.ok) {
        setSkills((prev) => prev.filter((skill) => skill.id !== id));
      } else {
        alert("Failed to delete skill.");
      }
    } catch (error) {
      console.error("Error delete:", error);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSkills = useMemo(() => {
    return skills.filter((s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [skills, searchQuery]);

  if (loadError)
    return (
      <div className="collection-state" role="alert">
        <p>{loadError}</p>
        <button className="button" onClick={fetchSkills}>
          Retry connection
        </button>
      </div>
    );

  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Content</p>
          <h1>Manage Skills</h1>
          <p>The technologies listed in the Stack section of your portfolio.</p>
        </div>
        <Link href="/admin/skill/manage" className="button">
          <LuPlus size={18} aria-hidden="true" />
          Add Skill
        </Link>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="dash-search w-full sm:max-w-sm">
          <LuSearch size={18} aria-hidden="true" />
          <input
            aria-label="Search skills"
            type="search"
            placeholder="Search skills, e.g. Next.js"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {!loading && (
          <p className="text-sm" role="status">
            {filteredSkills.length} of {skills.length} skills
          </p>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy={loading}>
        {loading
          ? [...Array(8)].map((_, i) => (
              <li key={i} className="h-[70px] animate-pulse rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--section)]" />
            ))
          : filteredSkills.map((skill) => (
              <li
                key={skill.id}
                className="dash-row-tile"
                data-busy={deletingId === skill.id ? "true" : undefined}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--background)] p-2.5 text-[var(--text)]">
                  <DynamicIcon name={skill.iconName || skill.name} />
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{skill.name}</span>
                <button
                  type="button"
                  aria-label={`Delete ${skill.name}`}
                  onClick={() => handleDelete(skill.id, skill.name)}
                  disabled={deletingId === skill.id}
                  className="icon-button danger"
                >
                  {deletingId === skill.id ? (
                    <LuLoader size={18} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <LuTrash2 size={18} aria-hidden="true" />
                  )}
                </button>
              </li>
            ))}
        {!loading && (
          <li className="contents">
            <Link href="/admin/skill/manage" className="dash-add-tile inline">
              <span>
                <LuPlus size={18} aria-hidden="true" />
              </span>
              New skill
            </Link>
          </li>
        )}
      </ul>
      {!loading && searchQuery && filteredSkills.length === 0 && (
        <p className="collection-state mt-3">No skills match “{searchQuery}”.</p>
      )}
    </div>
  );
}
