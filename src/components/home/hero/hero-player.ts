/**
 * Hero frame player (Phase 06; DESIGN.md §6; registry "hero-scrub"). Framework-free, loaded with
 * import() by HeroPlayerLoader only when JS + motion are allowed.
 *
 * Mapping: progress = scroll through the hero track (0..1) → target frame = progress × (n − 1).
 * The shown frame settles toward the target exponentially (no dead zones, reverses naturally) and
 * snaps when within 0.05 frame; then no more frames are requested (0 rAF at rest).
 *
 * Memory: encoded WebP blobs are kept (bounded by the sequence, ±25 MB desktop); decoded
 * ImageBitmaps live in a small LRU (DECODED_MAX). Never all frames decoded at once.
 * Loading: frame 1 first, then a coarse-to-fine sweep (every 32nd, 16th, … 1st) at low
 * concurrency, with frames near the current position promoted. Until the visitor scrolls into the
 * hero only the coarse layer (every COARSE-th frame, ±1/8 of the bytes) is fetched; the rest is
 * fetched once the hero is actually being scrubbed. Suspended (decoded cache released,
 * no scheduler subscription) while the hero is off screen or the tab is hidden.
 * Failure: if the manifest or the first frame fails, the poster stays and html.hero-scrub is
 * removed (static hero). Content never depends on the canvas.
 */
import { requestFrame, subscribe, type FrameInfo } from "@/lib/motion/scheduler";

export type Variant = "desktop" | "mobile";
type SeqInfo = { frames: number; width: number; height: number; path: string; pad: number };
type Manifest = { version: string; desktop: SeqInfo; mobile: SeqInfo; tracking: Record<Variant, string> };
export type Cover = { scale: number; dx: number; dy: number; width: number; height: number; srcW: number; srcH: number };
export type FrameListener = (state: { variant: Variant; frame: number; frames: number; cover: Cover; progress: number }) => void;

const DECODED_MAX = 10;
const CONCURRENCY = 4;
const COARSE = 8;
const SETTLE_RATE = 14; // 1/s
const MOBILE_QUERY = "(max-aspect-ratio: 4/5)";

export type HeroPlayer = { destroy(): void; onFrame(fn: FrameListener): () => void; variant(): Variant | null };

export function createHeroPlayer(section: HTMLElement, base: string): HeroPlayer {
  const html = document.documentElement;
  const slot = section.querySelector<HTMLElement>("[data-hero-canvas-slot]")!;
  const content = section.querySelector<HTMLElement>(".hero__content");
  const controller = new AbortController();
  const listeners = new Set<FrameListener>();
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d", { alpha: false })!;
  slot.appendChild(canvas);

  let manifest: Manifest | null = null;
  let variant: Variant | null = null;
  let seq: SeqInfo | null = null;
  let blobs: (Blob | null)[] = [];
  let inflight = new Map<number, Promise<Blob | null>>();
  const decoded = new Map<number, ImageBitmap>(); // insertion order = LRU
  const decoding = new Map<number, Promise<ImageBitmap | null>>();
  let queue: number[] = [];
  let active = 0;
  let shown = -1; // frame index currently drawn
  let current = 0; // settling position (float)
  let target = 0;
  let lastTime = 0;
  let cover: Cover = { scale: 1, dx: 0, dy: 0, width: 0, height: 0, srcW: 1, srcH: 1 };
  let unsubscribe: (() => void) | null = null;
  let visible = true;
  let destroyed = false;
  let generation = 0;
  let unlocked = false; // full sequence allowed (set on the first real scroll into the track)

  const url = (i: number) => `${base}/${seq!.path.replace("{0000}", String(i + 1).padStart(seq!.pad, "0"))}`;
  const setState = (state: string) => (section.dataset.heroState = state);
  setState("loading");

  function fetchFrame(i: number): Promise<Blob | null> {
    if (blobs[i]) return Promise.resolve(blobs[i]);
    const existing = inflight.get(i);
    if (existing) return existing;
    const gen = generation;
    const p = fetch(url(i), { signal: controller.signal })
      .then((r) => (r.ok ? r.blob() : null))
      .catch(() => null)
      .then((b) => {
        if (gen === generation) {
          inflight.delete(i);
          if (b) blobs[i] = b;
        }
        return b;
      });
    inflight.set(i, p);
    return p;
  }

  function pump() {
    while (active < CONCURRENCY && queue.length && !destroyed) {
      const next = unlocked ? 0 : queue.findIndex((j) => j % COARSE === 0);
      if (next < 0) break; // only fine frames left: wait for the visitor to scroll
      const i = queue.splice(next, 1)[0];
      if (blobs[i] || inflight.has(i)) continue;
      active++;
      fetchFrame(i).finally(() => {
        active--;
        if (Math.abs(i - Math.round(target)) < 3) requestFrame();
        pump();
      });
    }
  }

  /** Coarse-to-fine order: 0, then every 32nd, 16th, …, 1st frame. */
  function plan(n: number) {
    const order: number[] = [];
    const seen = new Uint8Array(n);
    for (let step = 32; step >= 1; step = step / 2) {
      for (let i = 0; i < n; i += step) {
        if (seen[i]) continue;
        seen[i] = 1;
        order.push(i);
      }
      if (step === 1) break;
    }
    if (!seen[n - 1]) order.push(n - 1);
    return order;
  }

  /** Promote the frames around `i` to the front of the queue. */
  function promote(i: number) {
    const near: number[] = [];
    for (let d = 0; d <= 6; d++) for (const j of [i + d, i - d]) if (j >= 0 && j < (seq?.frames ?? 0) && !blobs[j] && !near.includes(j)) near.push(j);
    queue = [...near, ...queue.filter((j) => !near.includes(j))];
    for (const j of near.slice(0, 3)) if (!unlocked && j % COARSE !== 0) void fetchFrame(j); // the exact frames being looked at
    pump();
  }

  function decode(i: number): Promise<ImageBitmap | null> {
    const hit = decoded.get(i);
    if (hit) {
      decoded.delete(i);
      decoded.set(i, hit);
      return Promise.resolve(hit);
    }
    const pending = decoding.get(i);
    if (pending) return pending;
    const blob = blobs[i];
    if (!blob) return Promise.resolve(null);
    const gen = generation;
    const p = createImageBitmap(blob)
      .then((bmp) => {
        decoding.delete(i);
        // Discard results that arrive after a variant switch, teardown, or suspension (off screen /
        // hidden tab): the decoded cache must stay empty while suspended.
        if (gen !== generation || destroyed || !unsubscribe) {
          bmp.close();
          return null;
        }
        decoded.set(i, bmp);
        while (decoded.size > DECODED_MAX) {
          const [old, oldBmp] = decoded.entries().next().value!;
          if (old === shown) {
            decoded.delete(old);
            decoded.set(old, oldBmp);
            continue;
          }
          oldBmp.close();
          decoded.delete(old);
        }
        return bmp;
      })
      .catch(() => {
        decoding.delete(i);
        return null;
      });
    decoding.set(i, p);
    return p;
  }

  /** Closest frame we can show right now (exact if loaded, else the nearest loaded neighbour). */
  function nearestLoaded(i: number) {
    const n = seq!.frames;
    for (let d = 0; d < n; d++) {
      if (i + d < n && blobs[i + d]) return i + d;
      if (i - d >= 0 && blobs[i - d]) return i - d;
    }
    return -1;
  }

  function resize() {
    const rect = slot.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      shown = -1; // force redraw
    }
    if (seq) {
      // object-fit: cover, centred: the same transform the hotspots use (CSS px).
      const scale = Math.max(rect.width / seq.width, rect.height / seq.height);
      cover = { scale, dx: (rect.width - seq.width * scale) / 2, dy: (rect.height - seq.height * scale) / 2, width: rect.width, height: rect.height, srcW: seq.width, srcH: seq.height };
    }
  }

  function draw(bmp: ImageBitmap, i: number) {
    const dpr = canvas.width / Math.max(1, cover.width);
    ctx.drawImage(bmp, cover.dx * dpr, cover.dy * dpr, seq!.width * cover.scale * dpr, seq!.height * cover.scale * dpr);
    shown = i;
    section.dataset.heroFrame = String(i + 1);
    if (!slot.hasAttribute("data-ready")) {
      slot.setAttribute("data-ready", "");
      setState("ready");
    }
  }

  function progressOf(frame: FrameInfo) {
    const top = section.getBoundingClientRect().top + frame.scrollY;
    const travel = Math.max(1, section.offsetHeight - frame.vh);
    return Math.min(1, Math.max(0, (frame.scrollY - top) / travel));
  }

  function onScheduler(frame: FrameInfo) {
    if (!seq || destroyed) return;
    const p = progressOf(frame);
    // Scroll depth for the parallax planes (CSS reads --hero-p; the player owns this variable).
    section.style.setProperty("--hero-p", p.toFixed(4));
    if (!unlocked && p > 0.002) {
      unlocked = true;
      pump();
    }
    target = p * (seq.frames - 1);
    const dt = lastTime ? Math.min(0.1, (frame.time - lastTime) / 1000) : 1 / 60;
    lastTime = frame.time;
    current += (target - current) * (1 - Math.exp(-SETTLE_RATE * dt));
    if (Math.abs(target - current) < 0.05) current = target;
    const want = Math.round(current);

    // Text overlay owned here: fades out between 18% and 38% so the reveal can breathe.
    if (content) {
      const fade = Math.min(1, Math.max(0, (p - 0.18) / 0.2));
      content.style.opacity = String(1 - fade);
      content.style.transform = `translateY(${(-fade * 24).toFixed(1)}px)`;
      content.style.visibility = fade >= 1 ? "hidden" : "";
    }

    const index = blobs[want] ? want : nearestLoaded(want);
    if (index >= 0 && index !== shown) {
      const hit = decoded.get(index);
      if (hit) draw(hit, index);
      else void decode(index).then((bmp) => bmp && !destroyed && (Math.abs(index - Math.round(current)) <= 2 || shown < 0) && (draw(bmp, index), emit(p)));
    }
    if (!blobs[want]) promote(want);
    // Decode one ahead in the direction of travel.
    const ahead = want + Math.sign(target - current || 1);
    if (ahead >= 0 && ahead < seq.frames && blobs[ahead] && !decoded.has(ahead)) void decode(ahead);

    emit(p);
    if (current !== target || index !== want) requestFrame();
    else lastTime = 0;
  }

  function emit(progress: number) {
    if (!seq || shown < 0) return;
    for (const fn of listeners) fn({ variant: variant!, frame: current, frames: seq.frames, cover, progress });
  }

  function releaseDecoded() {
    for (const bmp of decoded.values()) bmp.close();
    decoded.clear();
  }

  function setActive(on: boolean) {
    if (on && !unsubscribe && seq) {
      lastTime = 0;
      unsubscribe = subscribe(onScheduler);
    } else if (!on && unsubscribe) {
      unsubscribe();
      unsubscribe = null;
      releaseDecoded();
      shown = -1;
    }
  }

  async function load(v: Variant) {
    generation++;
    variant = v;
    seq = manifest![v];
    blobs = new Array(seq.frames).fill(null);
    inflight = new Map();
    releaseDecoded();
    shown = -1;
    section.dataset.heroVariant = v;
    section.dataset.heroFrames = String(seq.frames);
    resize();
    queue = plan(seq.frames);
    unlocked = false;
    // First frame (or the frame for the current scroll position) before anything else.
    const start = Math.round(progressOf({ scrollY: window.scrollY, vh: window.innerHeight, vw: 0, time: 0 }) * (seq.frames - 1));
    current = target = start;
    const first = await fetchFrame(start);
    if (!first) throw new Error("first frame failed");
    pump();
    setActive(visible && !document.hidden);
    requestFrame();
  }

  const mobileMedia = window.matchMedia(MOBILE_QUERY);
  const onVariantChange = () => {
    const v: Variant = mobileMedia.matches ? "mobile" : "desktop";
    if (manifest && v !== variant) load(v).catch(fail);
  };
  const onResize = () => {
    resize();
    requestFrame();
  };
  const onVisibility = () => setActive(visible && !document.hidden);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    setActive(visible && !document.hidden);
  });

  function fail(error: unknown) {
    if (destroyed || (error as Error)?.name === "AbortError") return;
    setState("error");
    html.classList.remove("hero-scrub");
    canvas.remove();
    if (content) content.removeAttribute("style");
  }

  fetch(`${base}/manifest.json`, { signal: controller.signal })
    .then((r) => {
      if (!r.ok) throw new Error(`manifest ${r.status}`);
      return r.json() as Promise<Manifest>;
    })
    .then((m) => {
      manifest = m;
      section.dataset.heroFrames = String(mobileMedia.matches ? m.mobile.frames : m.desktop.frames);
      return load(mobileMedia.matches ? "mobile" : "desktop");
    })
    .then(() => {
      if (destroyed) return;
      mobileMedia.addEventListener("change", onVariantChange);
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibility);
      io.observe(section);
    })
    .catch(fail);

  const stats = () => ({
    variant,
    frames: seq?.frames ?? 0,
    loaded: blobs.filter(Boolean).length,
    decoded: decoded.size,
    shown: shown + 1,
    target: Math.round(target) + 1,
    subscribed: Boolean(unsubscribe),
    bytes: blobs.reduce((sum, b) => sum + (b?.size ?? 0), 0),
  });
  (window as unknown as { __hero?: object }).__hero = { stats };

  return {
    variant: () => variant,
    onFrame(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      destroyed = true;
      generation++;
      controller.abort();
      setActive(false);
      releaseDecoded();
      io.disconnect();
      mobileMedia.removeEventListener("change", onVariantChange);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      listeners.clear();
      canvas.remove();
      slot.removeAttribute("data-ready");
      if (content) content.removeAttribute("style");
      blobs = [];
      delete section.dataset.heroState;
      delete (window as unknown as { __hero?: object }).__hero;
    },
  };
}
