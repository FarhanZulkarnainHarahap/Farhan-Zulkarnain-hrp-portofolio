"use client";
import { useConfirm } from "@/components/admin/Confirmation";
import Modal from "@/components/admin/Modal";

import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import {
  LuCircleCheck,
  LuExternalLink,
  LuImagePlus,
  LuLoader,
  LuPencilLine,
  LuPlus,
  LuSave,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";
import {
  ProjectGallery,
  revokePreviews,
  saveGallery,
  savedImages,
  toGalleryItems,
  type GalleryItem,
} from "@/components/admin/ProjectGallery";

interface Project {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  demoUrl: string | null;
  repoUrl: string | null;
  caseType?: string | null;
  caseProblem?: string | null;
  caseSolution?: string | null;
  caseResult?: string | null;
  tags?: string[] | string | null;
  features?: string[] | string | null;
  images?: unknown;
}

type ProjectForm = {
  title: string;
  description: string;
  demoUrl: string;
  repoUrl: string;
  caseType: string;
  tags: string;
  caseProblem: string;
  caseSolution: string;
  caseResult: string;
  features: string;
};

const emptyForm: ProjectForm = {
  title: "",
  description: "",
  demoUrl: "",
  repoUrl: "",
  caseType: "",
  tags: "",
  caseProblem: "",
  caseSolution: "",
  caseResult: "",
  features: "",
};

const listToText = (value?: string[] | string | null) => {
  if (!value) {
    return "";
  }

  return Array.isArray(value) ? value.join(", ") : value;
};

const projectToForm = (project: Project): ProjectForm => ({
  title: project.title,
  description: project.description,
  demoUrl: project.demoUrl ?? "",
  repoUrl: project.repoUrl ?? "",
  caseType: project.caseType ?? "",
  tags: listToText(project.tags),
  caseProblem: project.caseProblem ?? "",
  caseSolution: project.caseSolution ?? "",
  caseResult: project.caseResult ?? "",
  features: listToText(project.features),
});

export default function PortfolioPage() {
  const confirm = useConfirm();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editForm, setEditForm] = useState<ProjectForm>(emptyForm);
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (editPreview) URL.revokeObjectURL(editPreview);
    },
    [editPreview],
  );
  const [updating, setUpdating] = useState(false);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [progress, setProgress] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchPortfolios = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await apiFetch("/api/portofolios", {
        cache: "no-store",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Unable to load collection");
      const result = await response.json();
      if (result.success === false)
        throw new Error("Unable to load collection");
      if (response.ok && result.success) {
        setProjects(result.data);
      }
    } catch (error) {
      setLoadError("Unable to load this collection. Please retry.");
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setEditForm(projectToForm(project));
    setEditFile(null);
    setEditPreview(null);
    setGallery(toGalleryItems(project.images));
  };

  const closeEditModal = () => {
    if (updating) {
      return;
    }

    setEditingProject(null);
    setEditForm(emptyForm);
    setEditFile(null);
    setEditPreview(null);
    revokePreviews(gallery);
    setGallery([]);
  };

  const handleEditChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setEditForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleEditFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    setEditFile(selectedFile);
    setEditPreview(URL.createObjectURL(selectedFile));
  };

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault();

    if (!editingProject) {
      return;
    }

    setUpdating(true);
    const fields = () => {
      const data = new FormData();
      data.append("title", editForm.title);
      data.append("description", editForm.description);
      data.append("demoUrl", editForm.demoUrl);
      data.append("repoUrl", editForm.repoUrl);
      data.append("caseType", editForm.caseType);
      data.append("tags", editForm.tags);
      data.append("caseProblem", editForm.caseProblem);
      data.append("caseSolution", editForm.caseSolution);
      data.append("caseResult", editForm.caseResult);
      data.append("features", editForm.features);
      return data;
    };
    const data = fields();
    // Existing gallery images in their new order (removals included); new files follow below.
    data.append("images", JSON.stringify(savedImages(gallery)));

    if (editFile) {
      data.append("image", editFile);
    }

    try {
      const response = await apiFetch(`/api/portofolios/${editingProject.id}`, {
        method: "PUT",
        body: data,
        credentials: "include",
      });

      const result = await response.json();

      if (response.ok && result.success) {
        let saved = result.data;
        let message = "Project updated successfully.";
        if (gallery.some((item) => item.kind === "new")) {
          const outcome = await saveGallery(editingProject.id, gallery, fields, (done, total) =>
            setProgress(done < total ? `Uploading image ${done + 1} of ${total}...` : "Saving gallery..."),
          );
          if (outcome.project) saved = outcome.project;
          if (outcome.failed.length || !outcome.project)
            message = `Project updated, but some gallery images were not saved${outcome.failed.length ? `: ${outcome.failed.join(", ")}` : "."}`;
        }
        setProjects((current) =>
          current.map((project) =>
            project.id === editingProject.id ? saved : project,
          ),
        );
        setEditingProject(null);
        setEditFile(null);
        setEditPreview(null);
        revokePreviews(gallery);
        setGallery([]);
        setSuccessMessage(message);
      } else {
        alert("Failed to update project: " + (result.error || "Server error"));
      }
    } catch (error) {
      console.error("Error update:", error);
      alert("Connection error.");
    } finally {
      setUpdating(false);
      setProgress("");
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (
      !(await confirm(
        `Are you sure you want to delete the "${title}" project?`,
      ))
    )
      return;

    setDeletingId(id);
    try {
      const response = await apiFetch(`/api/portofolios/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setProjects((prev) => prev.filter((project) => project.id !== id));
        alert("Project deleted successfully");
      } else {
        alert(
          "Failed to delete project: " + (result.message || "Server error"),
        );
      }
    } catch (error) {
      console.error("Error delete:", error);
      alert("Connection error.");
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchPortfolios();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchPortfolios]);

  if (loadError)
    return (
      <div className="collection-state" role="alert">
        <p>{loadError}</p>
        <button className="button" onClick={fetchPortfolios}>
          Retry connection
        </button>
      </div>
    );

  if (loading) {
    return (
      <div className="collection-state" role="status">
        <span className="loading-line" />
        Loading projects…
      </div>
    );
  }

  const field = (
    name: keyof ProjectForm,
    label: string,
    options: { type?: string; rows?: number; placeholder?: string; required?: boolean; hint?: string } = {},
  ) => {
    const id = `edit-${name}`;
    const shared = {
      id,
      name,
      value: editForm[name],
      onChange: handleEditChange,
      placeholder: options.placeholder,
      required: options.required,
      className: "dash-input",
      "aria-describedby": options.hint ? `${id}-hint` : undefined,
    };
    return (
      <div className="dash-field">
        <label className="dash-label" htmlFor={id}>
          {label}
          {!options.required && <span className="optional"> (optional)</span>}
        </label>
        {options.rows ? (
          <textarea rows={options.rows} {...shared} />
        ) : (
          <input type={options.type || "text"} {...shared} />
        )}
        {options.hint && (
          <p className="dash-hint" id={`${id}-hint`}>
            {options.hint}
          </p>
        )}
      </div>
    );
  };

  return (
    <div>
      {successMessage && (
        <Modal
          label="Project updated"
          onClose={() => setSuccessMessage("")}
          busy={false}
        >
          <div className="dash-result">
            <div className="dash-result-icon">
              <LuCircleCheck size={28} aria-hidden="true" />
            </div>
            <h2>Update Complete</h2>
            <p>{successMessage}</p>
            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              className="button block"
            >
              Continue
            </button>
          </div>
        </Modal>
      )}

      {editingProject && (
        <Modal label="Edit project" onClose={closeEditModal} busy={updating}>
          <form onSubmit={handleUpdate} className="p-4 md:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="eyebrow">Edit project</p>
                <h2 className="mt-1 text-2xl">{editingProject.title}</h2>
                <p className="mt-1 text-sm">
                  Update the project details and the public case study.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                className="icon-button"
                aria-label="Close edit modal"
              >
                <LuX size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="dash-stack">
                <section className="dash-panel dash-stack" aria-labelledby="edit-basics">
                  <h3 id="edit-basics" className="dash-panel-title">Basics</h3>
                  {field("title", "Title", { required: true })}
                  {field("description", "Description", { rows: 4, required: true })}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {field("demoUrl", "Live URL", { type: "url", placeholder: "https://" })}
                    {field("repoUrl", "Repository URL", { type: "url", placeholder: "https://github.com/" })}
                  </div>
                </section>

                <section className="dash-panel dash-stack" aria-labelledby="edit-story">
                  <div>
                    <h3 id="edit-story" className="dash-panel-title">Case study</h3>
                    <p className="dash-hint mt-1">Shown on the public project page.</p>
                  </div>
                  {field("caseType", "Project type", { placeholder: "E-commerce platform, chat application…" })}
                  {field("tags", "Tech stack", {
                    rows: 3,
                    placeholder: "Next.js, TypeScript, Tailwind",
                    hint: "Separate with commas or new lines.",
                  })}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                    {field("caseProblem", "Problem", { rows: 5, placeholder: "What problem does this project solve?" })}
                    {field("caseSolution", "Solution", { rows: 5, placeholder: "How did you build the solution?" })}
                    {field("caseResult", "Result", { rows: 5, placeholder: "What was achieved?" })}
                  </div>
                  {field("features", "Features", {
                    rows: 4,
                    placeholder: "Product catalog, Checkout flow, Admin dashboard",
                    hint: "Separate with commas or new lines.",
                  })}
                </section>
              </div>

              <div className="dash-stack lg:sticky lg:top-0 lg:self-start">
                <section className="dash-panel dash-stack" aria-labelledby="edit-cover">
                  <h3 id="edit-cover" className="dash-panel-title">Cover image</h3>
                  <div className="dash-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={editPreview || editingProject.imageUrl} alt={editingProject.title} />
                  </div>
                  <label className="button secondary block">
                    <LuImagePlus size={18} aria-hidden="true" />
                    Change image
                    <input
                      type="file"
                      className="sr-only"
                      accept="image/*"
                      onChange={handleEditFileChange}
                    />
                  </label>
                </section>

                <ProjectGallery items={gallery} onChange={setGallery} disabled={updating} />

                <div className="dash-stack !gap-3">
                  <button type="submit" disabled={updating} className="button cta block">
                    {updating ? (
                      <LuLoader className="animate-spin" aria-hidden="true" />
                    ) : (
                      <LuSave size={18} aria-hidden="true" />
                    )}
                    {updating ? progress || "Updating…" : "Save Changes"}
                  </button>
                  <button type="button" onClick={closeEditModal} className="button secondary block">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </form>
        </Modal>
      )}

      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Content</p>
          <h1>Projects</h1>
          <p>The case studies visitors see on your portfolio, newest first.</p>
        </div>
        <Link href="/admin/portofolio/upload" className="button">
          <LuPlus size={18} aria-hidden="true" />
          New project
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <article
            key={project.id}
            className="dash-card"
            data-busy={deletingId === project.id ? "true" : undefined}
          >
            <div className="dash-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={project.imageUrl} alt="" loading="lazy" />
            </div>
            <div className="dash-card-body">
              <h2>{project.title}</h2>
              <p className="line-clamp-2">{project.description}</p>
              <div className="dash-card-actions">
                <button
                  type="button"
                  onClick={() => openEditModal(project)}
                  className="button secondary flex-1"
                >
                  <LuPencilLine size={16} aria-hidden="true" />
                  Edit
                </button>
                <a
                  aria-label={`Open ${project.title} website`}
                  href={project.demoUrl || `/projects/${project.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="icon-button"
                >
                  <LuExternalLink size={18} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  aria-label={`Delete ${project.title}`}
                  onClick={() => handleDelete(project.id, project.title)}
                  disabled={deletingId === project.id}
                  className="icon-button danger"
                >
                  {deletingId === project.id ? (
                    <LuLoader size={18} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <LuTrash2 size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </article>
        ))}

        <Link href="/admin/portofolio/upload" className="dash-add-tile">
          <span>
            <LuPlus size={22} aria-hidden="true" />
          </span>
          {projects.length ? "Add another project" : "Add your first project"}
        </Link>
      </div>
    </div>
  );
}
