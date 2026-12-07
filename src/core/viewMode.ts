import { useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// View mode: the cinematic 3D "journey" or a plain, fast "overview" page.
// - Motion off (2D mode) is a saved preference (localStorage).
// - Quick view is a one-off switch to the overview for this visit.
// ---------------------------------------------------------------------------

export type ViewMode = "journey" | "overview";
const KEY = "sp-motion";

const readMotionOff = () => {
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
};

let motionOff = readMotionOff();
let quickView = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export const getViewMode = (): ViewMode => (motionOff || quickView ? "overview" : "journey");
export const isMotionOff = () => motionOff;
export const isQuickView = () => quickView;

export function setMotionOff(off: boolean) {
  motionOff = off;
  if (!off) quickView = false;
  try {
    localStorage.setItem(KEY, off ? "off" : "on");
  } catch {
    /* storage unavailable: keep for this visit only */
  }
  emit();
}

export function setQuickView(on: boolean) {
  quickView = on;
  emit();
}

/** Re-renders when the mode or the motion preference changes. */
export function useViewMode() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return { mode: getViewMode(), motionOff, quickView };
}
