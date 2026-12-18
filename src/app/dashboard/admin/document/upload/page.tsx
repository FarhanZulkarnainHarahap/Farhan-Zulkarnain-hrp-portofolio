"use client";

import { useState, ChangeEvent, FormEvent } from "react";
import {
  LuArrowLeft,
  LuFileUp,
  LuShieldCheck,
  LuRefreshCw,
  LuFileText,
  LuX,
  LuChevronDown,
} from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api-client";

export default function UploadDocPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Resume"); // Default category
  const maxFileSize = 4 * 1024 * 1024;

  // Handle file selection
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const isPdf =
        selectedFile.type === "application/pdf" ||
        selectedFile.type === "" ||
        selectedFile.type === "application/octet-stream";

      if (!isPdf || !selectedFile.name.toLowerCase().endsWith(".pdf")) {
        alert("Only PDF files are allowed!");
        e.target.value = "";
        return;
      }

      if (selectedFile.size > maxFileSize) {
        alert("PDF size must be 4MB or less.");
        e.target.value = "";
        return;
      }

      setFile(selectedFile);
    }
  };

  // Submit to backend
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || !name) return alert("Name and file are required!");

    setLoading(true);
    const data = new FormData();
    data.append("name", name);
    data.append("category", category);
    data.append("file", file);
    try {
      const response = await apiFetch("/api/documents", {
        method: "POST",
        body: data,
        credentials: "include",
      });

      const result = await response.json().catch(() => ({
        success: false,
        error: `Server returned status ${response.status}`,
      }));

      if (response.ok && result.success) {
        alert("Document uploaded successfully!");
        router.push("/admin/document");
        router.refresh();
      } else {
        alert("Failed: " + (result.error || "Document upload failed"));
      }
    } catch (error) {
      console.error(error);
      alert("Server connection error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/document" className="dash-back">
        <LuArrowLeft size={18} aria-hidden="true" />
        All documents
      </Link>
      <div className="admin-page-heading mt-2">
        <div>
          <h1>Upload Document</h1>
          <p>Add a CV, diploma or certificate as a PDF.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="dash-panel dash-stack !gap-6">
        <div className="dash-field">
          <label className="dash-label" htmlFor="document-name">
            Document name
          </label>
          <input
            id="document-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Example: CV_Farhan_2026"
            className="dash-input"
          />
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="document-category">
            Category
          </label>
          <div className="dash-input-wrap">
            <select
              id="document-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="dash-input !pl-[14px]"
            >
              <option value="Resume">CV / Resume</option>
              <option value="Certificate">Certificate</option>
              <option value="Education">Diploma / Education Document</option>
              <option value="Other">Other</option>
            </select>
            <LuChevronDown size={18} aria-hidden="true" className="trailing" />
          </div>
        </div>

        <div className="dash-field">
          <span className="dash-label" id="document-file-label">
            File (PDF)
          </span>
          {file ? (
            <div className="dash-file-row">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] border border-[var(--border)] text-[var(--primary)]">
                  <LuFileText size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text)]">{file.name}</p>
                  <p className="font-mono text-[13px]">{(file.size / 1024).toFixed(0)} KB</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Remove selected file"
                onClick={() => setFile(null)}
                className="icon-button danger"
              >
                <LuX size={18} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <label className="dash-dropzone">
              <span className="dash-dropzone-icon">
                <LuFileUp size={22} aria-hidden="true" />
              </span>
              <strong>Choose a PDF file</strong>
              <span>One file, PDF only</span>
              <input
                type="file"
                className="sr-only"
                accept=".pdf"
                aria-labelledby="document-file-label"
                onChange={handleFileChange}
              />
            </label>
          )}
        </div>

        <button type="submit" disabled={loading} className="button cta block">
          {loading ? (
            <LuRefreshCw className="animate-spin" aria-hidden="true" />
          ) : (
            <LuShieldCheck size={18} aria-hidden="true" />
          )}
          {loading ? "Uploading…" : "Save Document"}
        </button>
      </form>
    </div>
  );
}
