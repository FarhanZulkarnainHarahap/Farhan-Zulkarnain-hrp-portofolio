"use client";
/**
 * Starts the hero frame player (./hero-player) after hydration, only when:
 *  - motion is allowed (the site's "Reduce motion" choice is off; the OS setting is not used), and
 *  - the device is not asking to save data and does not report very low memory (< 2 GB).
 * The head script in layout.tsx applies html.hero-scrub before first paint under the same rules,
 * so the pinned layout never shifts when the player starts; this loader removes the class when
 * the player is not used. Destroyed on unmount (route change).
 */
import { useEffect, useRef, useState } from "react";
import { HERO_MEDIA } from "@/lib/hero/media";
import { motionAllowed } from "@/lib/motion/config";
import type { HeroPlayer } from "./hero-player";
import { HeroHotspots } from "./HeroHotspots";

export function heroAllowed() {
  if (!motionAllowed()) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 2) return false;
  return true;
}

export function HeroPlayerLoader() {
  const anchor = useRef<HTMLSpanElement>(null);
  const [player, setPlayer] = useState<HeroPlayer | null>(null);

  useEffect(() => {
    const section = anchor.current?.closest<HTMLElement>("[data-hero]");
    const html = document.documentElement;
    if (!section || !heroAllowed()) {
      html.classList.remove("hero-scrub");
      return;
    }
    html.classList.add("hero-scrub");
    let instance: HeroPlayer | null = null;
    let cancelled = false;
    import("./hero-player")
      .then(({ createHeroPlayer }) => {
        if (cancelled) return;
        instance = createHeroPlayer(section, HERO_MEDIA.base);
        setPlayer(instance);
      })
      .catch(() => html.classList.remove("hero-scrub"));
    return () => {
      cancelled = true;
      instance?.destroy();
      setPlayer(null);
      html.classList.remove("hero-scrub");
    };
  }, []);

  return (
    <>
      <span ref={anchor} hidden />
      <HeroHotspots player={player} />
    </>
  );
}
