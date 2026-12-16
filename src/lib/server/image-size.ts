/**
 * Pixel size of project images, so screenshots are shown at their own ratio (never cropped)
 * inside a frame that is locked before the image loads. Cloudinary answers `fl_getinfo` with a
 * small JSON; the answer is cached for a day. Anything else (or a failed lookup) returns null and
 * the frame falls back to 16:10 with the image covering it.
 */
import { isCloudinaryImage } from "@/lib/image-loader";
import type { ProjectMedia } from "@/lib/case-study/media";

const DAY = 60 * 60 * 24;

async function cloudinarySize(src: string): Promise<{ width: number; height: number } | null> {
  try {
    const url = src.replace("/image/upload/", "/image/upload/fl_getinfo/");
    const response = await fetch(url, {
      next: { revalidate: DAY },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const info: unknown = await response.json();
    const input = (info as { input?: { width?: unknown; height?: unknown } }).input;
    const width = Number(input?.width);
    const height = Number(input?.height);
    return width > 0 && height > 0 ? { width, height } : null;
  } catch {
    return null;
  }
}

/** Fills in width/height where they are missing and can be measured. */
export async function measureMedia(list: ProjectMedia[]): Promise<ProjectMedia[]> {
  return Promise.all(
    list.map(async (media) => {
      if ((media.width && media.height) || !isCloudinaryImage(media.src)) return media;
      const size = await cloudinarySize(media.src);
      return size ? { ...media, ...size } : media;
    }),
  );
}
