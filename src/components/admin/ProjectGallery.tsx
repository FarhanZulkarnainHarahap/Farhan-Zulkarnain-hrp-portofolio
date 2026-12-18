"use client";
/**
 * Gallery editor for a project (Portfolio.images in the API): the screenshots shown after the
 * cover on the public case study. Existing images and new files live in one ordered list; on save
 * the new files are uploaded one per request (POST /api/portofolios/:id/images, the serverless
 * body limit is ~4.5 MB) and the final order, alt texts and captions are written with the
 * project's PUT. See saveGallery().
 */
import { useEffect, useRef, type ChangeEvent } from "react";
import { LuArrowDown, LuArrowUp, LuImagePlus, LuTrash2 } from "react-icons/lu";
import { apiFetch } from "@/lib/api-client";

export type GalleryImage = {
  url: string;
  alt: string;
  caption: string | null;
  width: number | null;
  height: number | null;
};

export type GalleryItem =
  | ({ kind: "saved"; key: string } & GalleryImage)
  | { kind: "new"; key: string; file: File; preview: string; alt: string; caption: string };

export const MAX_GALLERY_IMAGES = 12;
/** Below the serverless request limit (~4.5 MB) with room for the form fields. */
export const MAX_GALLERY_BYTES = 4 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

let counter = 0;
const nextKey = () => `g${Date.now().toString(36)}${(counter++).toString(36)}`;

/** API value → editor items (tolerates strings and partial objects). */
export function toGalleryItems(value: unknown): GalleryItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): GalleryItem[] => {
    const record = typeof raw === "string" ? { url: raw } : raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
    const url = typeof record?.url === "string" ? record.url : typeof record?.src === "string" ? record.src : "";
    if (!url) return [];
    return [
      {
        kind: "saved",
        key: nextKey(),
        url,
        alt: typeof record?.alt === "string" ? record.alt : "",
        caption: typeof record?.caption === "string" ? record.caption : null,
        width: typeof record?.width === "number" ? record.width : null,
        height: typeof record?.height === "number" ? record.height : null,
      },
    ];
  });
}

/** Saved items in editor order, as the API expects them in `images`. */
export function savedImages(items: GalleryItem[]): GalleryImage[] {
  return items.flatMap((item) =>
    item.kind === "saved"
      ? [{ url: item.url, alt: item.alt.trim(), caption: item.caption?.trim() || null, width: item.width, height: item.height }]
      : [],
  );
}

export function revokePreviews(items: GalleryItem[]) {
  for (const item of items) if (item.kind === "new") URL.revokeObjectURL(item.preview);
}

/**
 * Uploads the new files of `items` for project `id`, then writes the full list in editor order
 * with one PUT built by `fields()` (the project's form data; the PUT replaces every field).
 * Returns the saved project and the names of files that could not be uploaded.
 */
export async function saveGallery(
  id: string,
  items: GalleryItem[],
  fields: () => FormData,
  onProgress?: (done: number, total: number) => void,
): Promise<{ project: unknown | null; failed: string[] }> {
  const fresh = items.filter((item) => item.kind === "new");
  if (!fresh.length) return { project: null, failed: [] };
  const uploaded = new Map<string, GalleryImage>();
  const failed: string[] = [];
  for (const [index, item] of fresh.entries()) {
    onProgress?.(index, fresh.length);
    const body = new FormData();
    body.append("image", item.file);
    body.append("alt", item.alt.trim());
    body.append("caption", item.caption.trim());
    try {
      const response = await apiFetch(`/api/portofolios/${id}/images`, { method: "POST", body, credentials: "include" }, 60_000);
      const result = await response.json().catch(() => null);
      if (response.ok && result?.success && result.image?.url) uploaded.set(item.key, result.image as GalleryImage);
      else failed.push(item.file.name);
    } catch {
      failed.push(item.file.name);
    }
  }
  onProgress?.(fresh.length, fresh.length);
  const ordered = items.flatMap((item): GalleryImage[] => {
    if (item.kind === "saved") return savedImages([item]);
    const image = uploaded.get(item.key);
    return image ? [image] : [];
  });
  const body = fields();
  body.set("images", JSON.stringify(ordered));
  const response = await apiFetch(`/api/portofolios/${id}`, { method: "PUT", body, credentials: "include" });
  const result = await response.json().catch(() => null);
  return { project: response.ok && result?.success ? result.data : null, failed };
}

export function ProjectGallery({
  items,
  onChange,
  disabled = false,
}: {
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  disabled?: boolean;
}) {
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);
  // Object URLs of files still in the list are released when the editor goes away.
  useEffect(() => () => revokePreviews(latest.current), []);

  const room = MAX_GALLERY_IMAGES - items.length;

  const add = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const rejected: string[] = [];
    const accepted = files.filter((file) => {
      const ok = ACCEPT.includes(file.type) && file.size <= MAX_GALLERY_BYTES;
      if (!ok) rejected.push(file.name);
      return ok;
    });
    const taken = accepted.slice(0, Math.max(0, room));
    if (rejected.length) alert(`Skipped (JPG, PNG or WebP up to 4 MB only): ${rejected.join(", ")}`);
    if (accepted.length > taken.length) alert(`A project can have at most ${MAX_GALLERY_IMAGES} gallery images.`);
    onChange([
      ...items,
      ...taken.map((file) => ({
        kind: "new" as const,
        key: nextKey(),
        file,
        preview: URL.createObjectURL(file),
        alt: "",
        caption: "",
      })),
    ]);
  };

  const update = (key: string, patch: { alt?: string; caption?: string }) =>
    onChange(items.map((item) => (item.key === key ? ({ ...item, ...patch } as GalleryItem) : item)));
  const move = (index: number, step: number) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + step, 0, item);
    onChange(next);
  };
  const remove = (key: string) => {
    const item = items.find((entry) => entry.key === key);
    if (item?.kind === "new") URL.revokeObjectURL(item.preview);
    onChange(items.filter((entry) => entry.key !== key));
  };

  const full = disabled || room <= 0;

  return (
    <section aria-labelledby="gallery-title" className="dash-panel">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 id="gallery-title" className="dash-panel-title">
            Gallery
          </h3>
          <p className="dash-hint mt-1">
            Extra screenshots shown after the cover on the case study. JPG, PNG or WebP, up to 4 MB each.
          </p>
        </div>
        <span className="dash-chip mono">
          {items.length} / {MAX_GALLERY_IMAGES}
        </span>
      </div>

      {items.length > 0 && (
        <ol className="mb-4 grid gap-3">
          {items.map((item, index) => (
            <li
              key={item.key}
              className="grid grid-cols-[6rem_1fr] gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--background)] p-3"
            >
              <div className="relative h-[3.375rem] w-24 overflow-hidden rounded-md bg-[var(--section)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.kind === "new" ? item.preview : item.url} alt="" className="h-full w-full object-cover" />
                {item.kind === "new" && <span className="dash-thumb-badge">New</span>}
              </div>
              <div className="col-start-2 row-start-1 flex items-start justify-end gap-1">
                <button
                  type="button"
                  className="icon-button small"
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={`Move image ${index + 1} up`}
                >
                  <LuArrowUp size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button small"
                  disabled={disabled || index === items.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={`Move image ${index + 1} down`}
                >
                  <LuArrowDown size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button small danger"
                  disabled={disabled}
                  onClick={() => remove(item.key)}
                  aria-label={`Remove image ${index + 1}`}
                >
                  <LuTrash2 size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="col-span-2 grid min-w-0 gap-2">
                <input
                  type="text"
                  value={item.alt}
                  maxLength={300}
                  disabled={disabled}
                  onChange={(event) => update(item.key, { alt: event.target.value })}
                  placeholder="Alt text: what the screenshot shows"
                  aria-label={`Alt text for image ${index + 1}`}
                  className="dash-input"
                />
                <input
                  type="text"
                  value={item.caption ?? ""}
                  maxLength={300}
                  disabled={disabled}
                  onChange={(event) => update(item.key, { caption: event.target.value })}
                  placeholder="Caption (optional)"
                  aria-label={`Caption for image ${index + 1}`}
                  className="dash-input"
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      <label className="dash-dropzone !py-4" aria-disabled={full ? "true" : undefined}>
        <span className="inline-flex items-center gap-2">
          <LuImagePlus size={18} aria-hidden="true" />
          <strong>{room > 0 ? "Add images" : "Gallery is full"}</strong>
        </span>
        <input
          type="file"
          className="sr-only"
          accept={ACCEPT.join(",")}
          multiple
          disabled={full}
          onChange={add}
          aria-label="Add gallery images"
        />
      </label>
    </section>
  );
}
