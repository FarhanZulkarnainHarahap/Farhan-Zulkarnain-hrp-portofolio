/**
 * The one scroll authority (DESIGN.md §7): native scrolling, observed by ONE passive scroll and
 * resize listener pair that schedules at most one requestAnimationFrame. Subscribers (hero player,
 * journey rail) read the frame snapshot; a subscriber that is still animating (for example the hero
 * settling onto a frame) calls requestFrame() to get another tick. With no work pending there is no
 * rAF and no listener at all.
 */
export type FrameInfo = { scrollY: number; vw: number; vh: number; time: number };
export type Subscriber = (frame: FrameInfo) => void;

const subscribers = new Set<Subscriber>();
let raf = 0;
let listening = false;
let ticks = 0;

function tick(time: number) {
  raf = 0;
  ticks++;
  const frame: FrameInfo = {
    scrollY: window.scrollY,
    vw: window.innerWidth,
    vh: window.innerHeight,
    time,
  };
  for (const sub of subscribers) sub(frame);
}

/** Ask for one more frame (coalesced: never more than one pending). */
export function requestFrame() {
  if (!raf && subscribers.size) raf = requestAnimationFrame(tick);
}

function listen(on: boolean) {
  if (on === listening) return;
  listening = on;
  const method = on ? "addEventListener" : "removeEventListener";
  window[method]("scroll", requestFrame, { passive: true } as AddEventListenerOptions);
  window[method]("resize", requestFrame);
}

/** Subscribe to scroll/resize-driven frames. Returns the unsubscribe function. */
export function subscribe(sub: Subscriber) {
  subscribers.add(sub);
  listen(true);
  requestFrame();
  return () => {
    subscribers.delete(sub);
    if (!subscribers.size) {
      listen(false);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

/** Test/diagnostic hook (window.__motion.scheduler). */
export function schedulerStats() {
  return { subscribers: subscribers.size, listening, pending: raf !== 0, ticks };
}
