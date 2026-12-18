"use client";
import { useConfirm } from "@/components/admin/Confirmation";

import { useCallback, useEffect, useState } from "react";
import {
  LuFileText,
  LuDownload,
  LuTrash2,
  LuPlus,
  LuCalendar,
  LuHardDrive,
} from "react-icons/lu";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";

// Interface aligned with the Prisma database.
interface Document {
  id: string;
  name: string;
  fileUrl: string;
  category: string;
  size: number; // Dalam satuan Bytes
  createdAt: string;
}
export default function DocumentsPage() {
  const confirm = useConfirm();
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // Format bytes to KB/MB.
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Fetch data from API.
  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await apiFetch("/api/documents", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Unable to load collection");
      const result = await response.json();
      if (result.success === false)
        throw new Error("Unable to load collection");
      if (response.ok && result.success) {
        setDocs(result.data);
      }
    } catch (error) {
      setLoadError("Unable to load this collection. Please retry.");
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchDocuments();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchDocuments]);

  // Delete document.
  const handleDelete = async (id: string) => {
    if (!(await confirm("Delete this document permanently?"))) return;

    try {
      const res = await apiFetch(`/api/documents/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await res.json().catch(() => null);

      if (!res.ok || !result?.success) {
        alert(result?.error || result?.message || "Failed to delete document");
        return;
      }

      if (res.ok) {
        setDocs((currentDocs) => currentDocs.filter((doc) => doc.id !== id));
      }
    } catch (error) {
      console.error("Delete document error:", error);
      alert("Failed to delete file");
    }
  };

  if (loadError)
    return (
      <div className="collection-state" role="alert">
        <p>{loadError}</p>
        <button className="button" onClick={fetchDocuments}>
          Retry connection
        </button>
      </div>
    );

  if (loading) {
    return (
      <div className="collection-state" role="status">
        <span className="loading-line" />
        Loading documents…
      </div>
    );
  }

  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Content</p>
          <h1>Documents</h1>
          <p>CV, certificates and diplomas offered for download on your portfolio.</p>
        </div>
        <Link href="/admin/document/upload" className="button">
          <LuPlus size={18} aria-hidden="true" />
          Upload document
        </Link>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th scope="col">Document</th>
              <th scope="col">Category</th>
              <th scope="col">Size</th>
              <th scope="col" className="text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {docs.length > 0 ? (
              docs.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <div className="flex items-center gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--background)] text-[var(--primary)]">
                        <LuFileText size={20} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--text)]">{doc.name}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[13px]">
                          <LuCalendar size={13} aria-hidden="true" />
                          {new Date(doc.createdAt).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="dash-chip">{doc.category}</span>
                  </td>
                  <td>
                    <span className="flex items-center gap-2 font-mono text-[13px] text-[var(--muted)]">
                      <LuHardDrive size={14} aria-hidden="true" />
                      {formatFileSize(doc.size)}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="icon-button"
                        aria-label={`Open ${doc.name}`}
                      >
                        <LuDownload size={18} aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        aria-label={`Delete ${doc.name}`}
                        onClick={() => handleDelete(doc.id)}
                        className="icon-button danger"
                      >
                        <LuTrash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="!py-16 text-center">
                  <p>No documents uploaded yet.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="dash-table-foot">
          <p>
            {docs.length} {docs.length === 1 ? "document" : "documents"}
          </p>
        </div>
      </div>
    </div>
  );
}
