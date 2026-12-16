/**
 * Project media model (1 … n images per project) and the gallery layout planner.
 *
 * Sources, in order: the API's `imageUrl` (always the cover), then `images` from the API if the
 * backend ever sends them (read in lib/server/content.ts → getCachedProjectImages), then local
 * extras from src/content/case-studies.ts. Width/height are optional: Cloudinary images are
 * measured on the server (lib/server/image-size.ts); unknown sizes fall back to a 16:10 frame.
 */

export type MediaKind = "cover" | "screen" | "detail" | "mobile";

export type ProjectMedia = {
  src: string;
  alt: string;
  caption?: string;
  kind?: MediaKind;
  width?: number;
  height?: number;
};

/** Sized media: every item has a ratio, so frames are locked before the image loads (no CLS). */
export type SizedMedia = ProjectMedia & { ratio: number; measured: boolean };

export const FALLBACK_RATIO = 16 / 10;

export function withRatio(media: ProjectMedia): SizedMedia {
  const measured = Boolean(media.width && media.height);
  return { ...media, ratio: measured ? media.width! / media.height! : FALLBACK_RATIO, measured };
}

export const isPortrait = (media: SizedMedia) => media.ratio < 0.9;

/** Same image twice (e.g. the API and the local list both name it) is shown once. */
export function uniqueMedia(list: ProjectMedia[]) {
  const seen = new Set<string>();
  return list.filter((item) => {
    const key = item.src.trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Gallery rows for the images after the cover. Rows vary on purpose (pair → wide → offset →
 * trio …) so a long gallery never reads as a grid of identical cards; inside a row, column
 * widths follow the images' ratios, so every image in a row has the same height and none is
 * cropped. Phone screenshots are grouped (up to three side by side) instead of being blown up.
 */
export type GalleryRow =
  | { layout: "wide"; items: SizedMedia[] }
  | { layout: "offset"; items: SizedMedia[]; side: "start" | "end" }
  | { layout: "row"; items: SizedMedia[] };

export function planGallery(items: SizedMedia[]): GalleryRow[] {
  const rows: GalleryRow[] = [];
  const queue = [...items];
  const pattern = [2, 1, 1, 3] as const; // pair, wide, offset, trio, …
  let step = 0;
  let offsets = 0;
  while (queue.length) {
    const head = queue[0];
    if (isPortrait(head)) {
      // A run of phones: up to three together; a lone phone next to the following landscape.
      const phones: SizedMedia[] = [];
      while (queue.length && isPortrait(queue[0]) && phones.length < 3) phones.push(queue.shift()!);
      if (phones.length === 1 && queue.length) phones.unshift(queue.shift()!);
      rows.push({ layout: "row", items: phones });
      continue;
    }
    let take: number = pattern[step % pattern.length];
    take = Math.min(take, queue.length);
    // A lone phone right after this row would be stranded: pull it in.
    if (queue[take] && isPortrait(queue[take]) && !queue[take + 1] && take < 3) take += 1;
    const items = queue.splice(0, take);
    if (items.length === 1) {
      const wide = step % pattern.length === 1 || rows.length === 0;
      rows.push(
        wide
          ? { layout: "wide", items }
          : { layout: "offset", items, side: offsets++ % 2 ? "start" : "end" },
      );
    } else rows.push({ layout: "row", items });
    step++;
  }
  return rows;
}
