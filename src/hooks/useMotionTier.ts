"use client";
/**
 * Device motion tier (desktop / tablet / mobile / reduced), live with media-query changes.
 * Server render and hydration see "reduced" (the static, fully visible variant); the real tier
 * applies right after hydration, so markup never mismatches.
 */
import { useSyncExternalStore } from "react";
import { currentTier, TIER_QUERY, type MotionTier } from "@/lib/motion/config";

function subscribe(onChange: () => void) {
  const lists = Object.values(TIER_QUERY).map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

export function useMotionTier(): MotionTier {
  return useSyncExternalStore(subscribe, currentTier, () => "reduced");
}

/** True when the visitor chose "Reduce motion" on this site (or before hydration). */
export function useReducedMotion() {
  return useMotionTier() === "reduced";
}

/** Fine pointer with hover (magnetic, tilt, pointer glow are desktop-only). */
export function usePointerEffects() {
  return useMotionTier() === "desktop";
}
