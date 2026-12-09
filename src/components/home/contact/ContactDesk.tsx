"use client";
import { useRef, useState } from "react";
import { useMotionVisibility } from "@/hooks/useMotionVisibility";

/**
 * Compact desk illustration for #contact (not another cinematic scene). Independent layers:
 * - lamp: a real toggle button (aria-pressed); its pool of light is an HTML layer behind the
 *   drawing that breathes slowly (transform + opacity only, no animated blur).
 * - envelope: a button that opens its flap and moves focus to the first form field. It never
 *   submits anything.
 * - coffee steam: idle CSS loop.
 * Every loop pauses off screen (useMotionVisibility) and with the hidden tab; none run under
 * reduced motion.
 */
export function ContactDesk({ formSelector }: { formSelector: string }) {
  const [lamp, setLamp] = useState(true);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useMotionVisibility(root);

  function startWriting() {
    setOpen(true);
    const field = document.querySelector<HTMLElement>(`${formSelector} input, ${formSelector} textarea`);
    field?.focus();
  }

  return (
    <div ref={root} className="contact-desk" data-ambient data-lamp={lamp ? "on" : "off"} data-envelope={open ? "open" : "closed"}>
      <div className="contact-desk__stage">
        <span className="contact-desk__light" aria-hidden="true" />
        <svg viewBox="0 0 480 260" className="contact-desk__art" aria-hidden="true" focusable="false">
          {/* desk */}
          <rect x="16" y="214" width="448" height="10" rx="3" className="fill-(--prop-wood)" />
          <rect x="16" y="222" width="448" height="4" className="fill-(--prop-wood-dark)" />
          {/* lamp */}
          <g className="contact-desk__lamp">
            <rect x="384" y="206" width="56" height="8" rx="4" className="fill-(--prop-metal)" />
            <path d="M412 206 L398 132 L346 104" className="stroke-(--prop-metal)" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path d="M318 92 L372 92 L360 128 L330 128 Z" className="fill-(--prop-metal-soft)" transform="rotate(-24 346 110)" />
            <circle className="contact-desk__bulb" cx="350" cy="126" r="7" />
          </g>
          {/* envelope */}
          <g className="contact-desk__envelope">
            <rect x="70" y="176" width="120" height="38" rx="3" className="fill-(--prop-kraft)" />
            <path className="contact-desk__flap" d="M70 176 L130 200 L190 176" strokeWidth="1.5" />
            <rect x="84" y="184" width="40" height="3" rx="1.5" className="fill-(--prop-kraft-line)" opacity="0.6" />
          </g>
          {/* mug + steam */}
          <g>
            <rect x="236" y="176" width="40" height="38" rx="5" className="fill-(--prop-ceramic)" />
            <path d="M276 184 q16 2 14 14 q-2 10 -14 10" fill="none" className="stroke-(--prop-ceramic)" strokeWidth="5" />
            <path className="steam steam--1" d="M248 168 q-8 -12 0 -24 q8 -12 0 -24" />
            <path className="steam steam--2" d="M262 168 q8 -12 0 -24 q-8 -12 0 -24" />
          </g>
        </svg>
      </div>
      <div className="contact-desk__controls">
        <button type="button" aria-pressed={lamp} onClick={() => setLamp((v) => !v)} className="contact-desk__button">
          Desk lamp
        </button>
        <button type="button" onClick={startWriting} className="contact-desk__button">
          Open the envelope
        </button>
      </div>
    </div>
  );
}
