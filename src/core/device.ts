// Device tier + capability detection. Evaluated once on load.
export type Tier = "desktop" | "tablet" | "mobile";

export function hasWebGL(): boolean {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).has("nowebgl")) return false;
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function getTier(): Tier {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (w < 768) return "mobile";
  if (w < 1100 || coarse) return "tablet";
  return "desktop";
}

export interface Quality {
  dpr: [number, number];
  stars: number;
  particles: number;
  waterSize: number;
  waterSeg: number;
  /** 0 → 1: ripple detail and glints in the water shader. */
  waterDetail: number;
  mountainSegs: number;
}

// Quality presets per tier — every expensive knob lives here.
export const QUALITY: Record<Tier, Quality> = {
  desktop: { dpr: [1, 1.75], stars: 1600, particles: 420, waterSize: 700, waterSeg: 240, waterDetail: 1, mountainSegs: 220 },
  tablet: { dpr: [1, 1.5], stars: 1000, particles: 240, waterSize: 600, waterSeg: 170, waterDetail: 0.7, mountainSegs: 160 },
  mobile: { dpr: [1, 1.25], stars: 600, particles: 120, waterSize: 520, waterSeg: 120, waterDetail: 0.4, mountainSegs: 110 },
};
