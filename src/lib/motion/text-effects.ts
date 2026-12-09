"use client";
/**
 * Text effects that are not splits (docs/SECTION_ANIMATION_MAP.md → "Text effects"). Patterns from
 * React Bits (DecryptedText, CountUp), rebuilt on GSAP so the site keeps one timeline engine:
 *
 *  - scramble: a short label decrypts from left to right (random glyphs settle into the real
 *    text). Only letters and digits change; spaces and punctuation stay, and the labels use the
 *    monospace face, so the width never changes (no layout shift).
 *  - countUp: a number counts from 0 to its value; the span is given a fixed width in `ch` first.
 *
 * Both write the existing text nodes' `nodeValue` (never textContent), so React keeps the nodes it
 * rendered, and both always finish on the exact original text. Once only, never looping: important
 * text never moves at rest.
 */
import { gsap } from "@/lib/gsap";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>";
const SCRAMBLES = /[A-Za-z0-9]/;
/** New glyphs at most every this many seconds (every frame would read as noise, not decoding). */
const GLYPH_STEP = 0.05;

function textNodes(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    if (node.nodeValue?.trim()) nodes.push(node as Text);
  return nodes;
}

/** Decrypt `el`'s text (DecryptedText). Returns the tween, or null when there is no text. */
export function scramble(el: Element, { duration = 0.9, delay = 0 } = {}) {
  const nodes = textNodes(el);
  if (!nodes.length) return null;
  const original = nodes.map((node) => node.nodeValue ?? "");
  const total = original.reduce((sum, text) => sum + text.length, 0);
  const state = { p: 0 };
  let last = -1;
  const render = (progress: number, final = false) => {
    let index = 0;
    nodes.forEach((node, n) => {
      let out = "";
      for (const ch of original[n]) {
        const settled = final || index / total < progress;
        out += settled || !SCRAMBLES.test(ch) ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        index += 1;
      }
      if (node.nodeValue !== out) node.nodeValue = out;
    });
  };
  return gsap.to(state, {
    p: 1,
    duration,
    delay,
    ease: "none",
    onStart: () => render(0),
    onUpdate() {
      const t = this.time();
      if (t - last < GLYPH_STEP && state.p < 1) return;
      last = t;
      render(state.p);
    },
    onComplete: () => render(1, true),
    // Killed early (unmount, route change): put the real text back.
    onInterrupt: () => render(1, true),
  });
}

/** Count a number up from 0 (CountUp). `el` holds only the number. */
export function countUp(el: HTMLElement, { duration = 1.4, delay = 0 } = {}) {
  const node = textNodes(el)[0];
  const target = Number(node?.nodeValue?.replace(/[^\d]/g, ""));
  if (!node || !Number.isFinite(target) || target <= 0) return null;
  const text = node.nodeValue ?? "";
  // Reserve the final width so the text after the number never moves while it counts.
  el.style.display = "inline-block";
  el.style.minWidth = `${text.length}ch`;
  el.style.fontVariantNumeric = "tabular-nums";
  const state = { n: 0 };
  node.nodeValue = "0";
  return gsap.to(state, {
    n: target,
    duration,
    delay,
    ease: "power2.out",
    onUpdate: () => {
      const value = String(Math.round(state.n));
      if (node.nodeValue !== value) node.nodeValue = value;
    },
    onComplete: () => {
      node.nodeValue = text;
    },
    onInterrupt: () => {
      node.nodeValue = text;
    },
  });
}
