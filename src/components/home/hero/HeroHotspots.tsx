"use client";
/**
 * The desk as a portfolio index (DESIGN.md §1, registry "hero-decor").
 *
 * Positions: Blender-tracked anchor keyframes (public/hero/<v>/track-<variant>.json, every N
 * frames, normalized frame coords + visible/unoccluded flag), interpolated for the player's
 * current frame and mapped through the SAME cover transform the canvas uses. The outer element
 * of each hotspot owns position + visibility (written directly to style in the player's frame
 * callback, never through React state); the inner layer owns idle/hover/press animation (CSS).
 * Hidden hotspots get `hidden`, so they leave the tab order. Hotspots are real links/buttons; the
 * same destinations are always available as the hero CTAs and the nav (semantic fallback).
 */
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { HERO_MEDIA } from "@/lib/hero/media";
import type { HeroPlayer, Variant } from "./hero-player";

type Key = { frame: number } & Record<string, [number, number, number]>;
type Track = { frames: number; every: number; keys: Key[] };

type Spot =
  | { id: string; anchor: string; kind: "link"; href: string; filter?: string; label: string; hint: string }
  | { id: string; anchor: string; kind: "toggle" | "button"; label: string; hint: string }
  | { id: string; anchor: string; kind: "decor" };

const SPOTS: Spot[] = [
  { id: "laptop", anchor: "laptop", kind: "link", href: "#projects", filter: "full-stack", label: "Development projects", hint: "Laptop" },
  { id: "report", anchor: "report", kind: "link", href: "#projects", filter: "data-entry", label: "Data entry work", hint: "Printed report" },
  { id: "notebook", anchor: "notebook", kind: "link", href: "#about", label: "About me", hint: "Notebook" },
  { id: "envelope", anchor: "envelope", kind: "link", href: "#contact", label: "Contact", hint: "Envelope" },
  { id: "lamp", anchor: "lamp", kind: "toggle", label: "Desk lamp", hint: "Lamp" },
  { id: "coffee", anchor: "coffee", kind: "button", label: "Coffee", hint: "Coffee" },
  { id: "caret", anchor: "caret", kind: "decor" },
  { id: "plant", anchor: "plant", kind: "decor" },
];

function sample(track: Track, frame: number, anchor: string): [number, number, boolean] | null {
  const keys = track.keys;
  if (!keys.length || !keys[0][anchor]) return null;
  const f = frame + 1; // tracking frames are 1-based
  let i = Math.min(keys.length - 1, Math.max(0, Math.floor((f - 1) / track.every)));
  while (i > 0 && keys[i].frame > f) i--;
  while (i < keys.length - 1 && keys[i + 1].frame <= f) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const span = b.frame - a.frame || 1;
  const t = Math.min(1, Math.max(0, (f - a.frame) / span));
  const [ax, ay, av] = a[anchor];
  const [bx, by, bv] = b[anchor];
  return [ax + (bx - ax) * t, ay + (by - ay) * t, (t < 0.5 ? av : bv) === 1];
}

/** Lets the projects section switch category when the visitor picks a desk object. */
export function requestProjectFilter(category: string) {
  window.dispatchEvent(new CustomEvent("projects:filter", { detail: category }));
}

export function HeroHotspots({ player }: { player: HeroPlayer | null }) {
  const layer = useRef<HTMLDivElement>(null);
  const [lamp, setLamp] = useState(false);
  const [ripple, setRipple] = useState(0);

  useEffect(() => {
    if (!player || !layer.current) return;
    const root = layer.current;
    const tracks = new Map<Variant, Track | null>();
    const controller = new AbortController();
    const els = new Map(SPOTS.map((s) => [s.id, root.querySelector<HTMLElement>(`[data-spot="${s.id}"]`)!]));

    const load = (v: Variant) => {
      if (tracks.has(v)) return;
      tracks.set(v, null);
      fetch(`${HERO_MEDIA.base}/track-${v}.json`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((t: Track | null) => tracks.set(v, t))
        .catch(() => undefined);
    };

    // Text blocks of the hero overlay: hotspots never sit on top of readable copy. Their extents
    // (text ranges, not block boxes) are measured in stage coordinates only when the layout can
    // change (mount, stage resize, web fonts), so the per-frame work below is arithmetic only:
    // no layout reads in the frame loop (docs/PERFORMANCE_REPORT.md).
    const stage = root.closest<HTMLElement>("[data-hero-stage]");
    const copy = Array.from(stage?.querySelectorAll<HTMLElement>(".hero__content :is(p, h1, a)") ?? []);
    const MARGIN = 28;
    const overscan = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hero-overscan")) || 0;
    let blocked: DOMRect[] = [];
    let stageW = 0;
    let stageH = 0;
    let navH = 72;
    const measure = () => {
      if (!stage) return;
      const s0 = stage.getBoundingClientRect();
      stageW = s0.width;
      stageH = s0.height;
      navH = document.querySelector("[data-site-header]")?.getBoundingClientRect().height ?? 72;
      const range = document.createRange();
      blocked = copy.map((el) => {
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        return new DOMRect(r.left - s0.left, r.top - s0.top, r.width, r.height);
      });
    };
    measure();
    const resize = new ResizeObserver(measure);
    if (stage) resize.observe(stage);
    void document.fonts?.ready.then(measure);
    // The entrance (HeroMotion) slides the copy into place: measure again once it has played.
    const hero = root.closest("section");
    const settled = new MutationObserver(() => hero?.hasAttribute("data-alive") && measure());
    if (hero) settled.observe(hero, { attributes: true, attributeFilter: ["data-alive"] });
    // Breathing / ripple loops run only while the hotspot layer is on screen.
    const seen = new IntersectionObserver(([entry]) => root.toggleAttribute("data-visible", entry.isIntersecting));
    seen.observe(root);

    const off = player.onFrame(({ variant, frame, cover, progress }) => {
      load(variant);
      const track = tracks.get(variant);
      const checkCopy = progress < 0.32; // the copy has faded out after ~38 % of the track
      const covered = (vx: number, vy: number) =>
        vy < navH + MARGIN ||
        (checkCopy &&
          blocked.some((r) => vx > r.left - MARGIN && vx < r.right + MARGIN && vy > r.top - MARGIN && vy < r.bottom + MARGIN));
      root.toggleAttribute("data-active", Boolean(track) && progress < 0.62);
      for (const spot of SPOTS) {
        const el = els.get(spot.id);
        if (!el) continue;
        const s = track ? sample(track, frame, spot.anchor) : null;
        const x = s ? cover.dx + s[0] * cover.srcW * cover.scale : 0;
        const y = s ? cover.dy + s[1] * cover.srcH * cover.scale : 0;
        // Stage coordinates: the scene is overscanned for parallax.
        const vx = x - overscan;
        const vy = y - overscan;
        const inside = !!s && s[2] && vx > 24 && vx < stageW - 24 && vy < stageH - 24 && !covered(vx, vy);
        if (inside) {
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          if (el.hidden) el.hidden = false;
        } else if (!el.hidden) {
          el.hidden = true;
        }
      }
    });
    return () => {
      off();
      controller.abort();
      resize.disconnect();
      settled.disconnect();
      seen.disconnect();
    };
  }, [player]);

  if (!player) return null;

  return (
    <div ref={layer} className="hero__hotspots" data-lamp={lamp ? "on" : "off"} data-ambient>
      {SPOTS.map((spot, index) => {
        if (spot.kind === "decor")
          return (
            <span key={spot.id} data-spot={spot.id} hidden className="hotspot hotspot--decor" aria-hidden="true">
              <span className={`hotspot__decor hotspot__decor--${spot.id}`} />
            </span>
          );
        const inner = (
          <>
            <span className={`hotspot__fx hotspot__fx--${spot.id}`} aria-hidden="true" />
            <span className="hotspot__ring" aria-hidden="true" style={{ "--loop-i": index } as CSSProperties} />
            <span className="hotspot__label">{spot.label}</span>
          </>
        );
        if (spot.kind === "link")
          return (
            <a
              key={spot.id}
              data-spot={spot.id}
              hidden
              href={spot.href}
              className="hotspot"
              aria-label={`${spot.label} (${spot.hint.toLowerCase()} on the desk)`}
              onClick={() => spot.filter && requestProjectFilter(spot.filter)}
            >
              {inner}
            </a>
          );
        return (
          <button
            key={spot.id}
            data-spot={spot.id}
            hidden
            type="button"
            className="hotspot"
            aria-label={spot.kind === "toggle" ? "Desk lamp glow" : "Coffee"}
            aria-pressed={spot.kind === "toggle" ? lamp : undefined}
            data-ripple={spot.id === "coffee" ? ripple % 2 : undefined}
            onClick={() => (spot.kind === "toggle" ? setLamp((v) => !v) : setRipple((n) => n + 1))}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
