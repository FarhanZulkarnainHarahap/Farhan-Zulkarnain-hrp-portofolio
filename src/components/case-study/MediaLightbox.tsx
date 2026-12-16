"use client";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { pauseSmoothScroll, resumeSmoothScroll } from "@/lib/motion/scroll";
import {
  cloudinaryImageLoader,
  isCloudinaryImage,
  validImageSource,
} from "@/lib/image-loader";

export type LightboxItem = { src: string; alt: string; caption?: string };

/**
 * Full-screen viewer for the case study's screenshots. A native modal <dialog> (focus stays
 * inside, Esc closes, focus returns to the image that opened it); ← / → and swipes step through
 * the images. It listens for clicks on [data-lightbox="<index>"] inside `scope`, so the figures
 * themselves stay server-rendered.
 */
export function MediaLightbox({ items, scope }: { items: LightboxItem[]; scope: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const count = items.length;

  const go = useCallback(
    (step: number) => setIndex((current) => (current === null ? current : (current + step + count) % count)),
    [count],
  );

  useEffect(() => {
    const root = document.getElementById(scope);
    if (!root) return;
    const onClick = (event: MouseEvent) => {
      const trigger = (event.target as Element).closest<HTMLElement>("[data-lightbox]");
      if (!trigger || !root.contains(trigger)) return;
      const next = Number(trigger.dataset.lightbox);
      if (!Number.isInteger(next) || !items[next]) return;
      event.preventDefault();
      setIndex(next);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [items, scope]);

  // Opened after the slide has rendered, so the close button (autoFocus) takes focus.
  const open = index !== null;
  useEffect(() => {
    const node = dialog.current;
    if (!open || !node || node.open) return;
    node.showModal();
    pauseSmoothScroll();
  }, [open]);

  // Closing by Esc, the close button or the backdrop all end here.
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const onClose = () => {
      setIndex(null);
      resumeSmoothScroll();
    };
    node.addEventListener("close", onClose);
    return () => node.removeEventListener("close", onClose);
  }, []);

  // A pointer swipe of 48 px or more steps; a tap on the backdrop (outside the image) closes.
  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (event: React.PointerEvent) => {
    start.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const from = start.current;
    start.current = null;
    if (!from || count < 2) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(event.clientY - from.y)) go(dx < 0 ? 1 : -1);
  };

  const item = index === null ? null : items[index];
  const usable = item && validImageSource(item.src);

  return (
    <dialog
      ref={dialog}
      aria-label="Project images"
      className="case-lightbox"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(1);
        if (event.key === "ArrowLeft") go(-1);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget || (event.target as Element).hasAttribute("data-lightbox-stage"))
          dialog.current?.close();
      }}
    >
      {item && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-(--spacing-gutter) py-3">
            <p className="flex min-w-0 items-baseline gap-3 font-meta text-meta text-body" aria-live="polite">
              <span className="shrink-0 text-accent tabular-nums">
                {String(index! + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
              <span className="truncate">{item.caption || item.alt}</span>
            </p>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="case-lightbox__control"
              aria-label="Close"
              autoFocus
            >
              <X aria-hidden="true" />
            </button>
          </div>
          <div
            data-lightbox-stage
            className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-(--spacing-gutter) pb-6"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
          >
            {usable && (
              <div key={item.src} className="case-lightbox__image relative h-full w-full">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="100vw"
                  quality={80}
                  loader={isCloudinaryImage(item.src) ? cloudinaryImageLoader : undefined}
                  unoptimized={!isCloudinaryImage(item.src)}
                  className="object-contain"
                  draggable={false}
                />
              </div>
            )}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="case-lightbox__control case-lightbox__nav left-(--spacing-gutter)"
                  aria-label="Previous image"
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="case-lightbox__control case-lightbox__nav right-(--spacing-gutter)"
                  aria-label="Next image"
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
