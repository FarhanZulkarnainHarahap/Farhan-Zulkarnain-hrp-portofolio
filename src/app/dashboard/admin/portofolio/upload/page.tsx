"use client";
import Modal from "@/components/admin/Modal";

import { useEffect, useState, ChangeEvent, FormEvent } from "react";
import {
  LuArrowLeft,
  LuCloudUpload,
  LuCircleCheck,
  LuLink,
  LuCode,
  LuLoader,
} from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import { ProjectGallery, saveGallery, type GalleryItem } from "@/components/admin/ProjectGallery";

export default function UploadPortoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const [successOpen, setSuccessOpen] = useState(false);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [progress, setProgress] = useState("");
  const [galleryWarning, setGalleryWarning] = useState("");

  const [formData, setFormData] = useState({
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
  });

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return alert("Please choose a project image first!");

    setLoading(true);
    const fields = () => {
      const data = new FormData();
      data.append("title", formData.title);
      data.append("description", formData.description);
      data.append("demoUrl", formData.demoUrl);
      data.append("repoUrl", formData.repoUrl);
      data.append("caseType", formData.caseType);
      data.append("tags", formData.tags);
      data.append("caseProblem", formData.caseProblem);
      data.append("caseSolution", formData.caseSolution);
      data.append("caseResult", formData.caseResult);
      data.append("features", formData.features);
      return data;
    };
    const data = fields();
    data.append("image", file);

    try {
      const response = await apiFetch("/api/portofolios", {
        method: "POST",
        body: data,
        credentials: "include",
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Gallery files are uploaded after the project exists (one per request).
        if (gallery.length) {
          const outcome = await saveGallery(result.data.id, gallery, fields, (done, total) =>
            setProgress(done < total ? `Uploading image ${done + 1} of ${total}...` : "Saving gallery..."),
          );
          if (outcome.failed.length || !outcome.project)
            setGalleryWarning(
              `Some gallery images were not saved${outcome.failed.length ? `: ${outcome.failed.join(", ")}` : ""}. You can add them from Edit.`,
            );
        }
        setSuccessOpen(true);
        router.refresh();
      } else {
        alert("Failed: " + result.error);
      }
    } catch (error) {
      console.error(error);
      alert("Server connection error.");
    } finally {
      setLoading(false);
      setProgress("");
    }
  };

  type Field = keyof typeof formData;
  const field = (
    name: Field,
    label: string,
    options: {
      type?: string;
      rows?: number;
      placeholder?: string;
      required?: boolean;
      hint?: string;
      icon?: typeof LuLink;
    } = {},
  ) => {
    const id = `new-${name}`;
    const Icon = options.icon;
    const shared = {
      id,
      name,
      value: formData[name],
      onChange: handleChange,
      placeholder: options.placeholder,
      required: options.required,
      className: "dash-input",
      "aria-describedby": options.hint ? `${id}-hint` : undefined,
    };
    const control = options.rows ? (
      <textarea rows={options.rows} {...shared} />
    ) : (
      <input type={options.type || "text"} {...shared} />
    );
    return (
      <div className="dash-field">
        <label className="dash-label" htmlFor={id}>
          {label}
          {!options.required && <span className="optional"> (optional)</span>}
        </label>
        {Icon ? (
          <div className="dash-input-wrap">
            <Icon size={18} aria-hidden="true" />
            {control}
          </div>
        ) : (
          control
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
      {successOpen && (
        <Modal
          label="Project created"
          onClose={() => router.push("/admin/portofolio")}
          busy={false}
        >
          <div className="dash-result">
            <div className="dash-result-icon">
              <LuCircleCheck size={28} aria-hidden="true" />
            </div>
            <h2>Project Created</h2>
            <p>The project is saved and ready to appear on your portfolio.</p>
            {galleryWarning && (
              <p role="alert" className="warning">
                {galleryWarning}
              </p>
            )}
            <button
              type="button"
              onClick={() => router.push("/admin/portofolio")}
              className="button block"
            >
              Back to Projects
            </button>
          </div>
        </Modal>
      )}

      <Link href="/admin/portofolio" className="dash-back">
        <LuArrowLeft size={18} aria-hidden="true" />
        All projects
      </Link>
      <div className="admin-page-heading mt-2">
        <div>
          <h1>New project</h1>
          <p>Add a case study. Only the title, description and cover image are required.</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div className="dash-stack">
          <section className="dash-panel dash-stack" aria-labelledby="new-basics">
            <h2 id="new-basics" className="dash-panel-title">Basics</h2>
            {field("title", "Title", { required: true, placeholder: "Project name" })}
            {field("description", "Description", {
              rows: 5,
              required: true,
              placeholder: "One or two sentences about what it is and who it is for.",
            })}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {field("demoUrl", "Live URL", { type: "url", placeholder: "https://example.com", icon: LuLink })}
              {field("repoUrl", "Repository URL", { type: "url", placeholder: "https://github.com/…", icon: LuCode })}
            </div>
          </section>

          <section className="dash-panel dash-stack" aria-labelledby="new-story">
            <div>
              <h2 id="new-story" className="dash-panel-title">Case study</h2>
              <p className="dash-hint mt-1">Shown on the public project page.</p>
            </div>
            {field("caseType", "Project type", { placeholder: "E-commerce platform, chat application…" })}
            {field("tags", "Tech stack", {
              rows: 3,
              placeholder: "Next.js, TypeScript, Tailwind, PostgreSQL",
              hint: "Separate with commas or new lines.",
            })}
            {field("caseProblem", "Problem", { rows: 4, placeholder: "What problem does this project solve?" })}
            {field("caseSolution", "Solution", { rows: 4, placeholder: "How did you build or design the solution?" })}
            {field("caseResult", "Result", { rows: 4, placeholder: "What was improved, delivered, or achieved?" })}
            {field("features", "Features", {
              rows: 4,
              placeholder: "Product catalog, Checkout flow, Admin dashboard",
              hint: "Separate with commas or new lines.",
            })}
          </section>
        </div>

        <div className="dash-stack lg:sticky lg:top-[96px] lg:self-start">
          <section className="dash-panel dash-stack" aria-labelledby="new-cover">
            <h2 id="new-cover" className="dash-panel-title">Cover image</h2>
            {preview ? (
              <>
                <div className="dash-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Cover preview" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                  }}
                  className="button danger block"
                >
                  Remove image
                </button>
              </>
            ) : (
              <label className="dash-dropzone">
                <span className="dash-dropzone-icon">
                  <LuCloudUpload size={22} aria-hidden="true" />
                </span>
                <strong>Choose a screenshot</strong>
                <span>JPG or PNG, 16:9 works best</span>
                <input
                  type="file"
                  className="sr-only"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </section>

          <ProjectGallery items={gallery} onChange={setGallery} disabled={loading} />

          <div className="dash-stack !gap-3">
            <button type="submit" disabled={loading} className="button cta block">
              {loading ? (
                <LuLoader className="animate-spin" aria-hidden="true" />
              ) : (
                <LuCircleCheck size={18} aria-hidden="true" />
              )}
              {loading ? progress || "Publishing…" : "Publish Project"}
            </button>
            <button type="button" onClick={() => router.back()} className="button secondary block">
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
