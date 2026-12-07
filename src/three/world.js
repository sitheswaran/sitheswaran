import * as THREE from "three";

// Shared environment helpers: per-destination lighting and deterministic noise.

// Environmental lighting per scene (interpolated with story progress).
// aurora = sky brightness, tint = sunset progress (golden hour → dusk)
export const SCENE_LIGHT = [
  { aurora: 1.0, fog: 0.0072, key: 1.0, tint: 0.0 },
  { aurora: 1.0, fog: 0.0075, key: 0.97, tint: 0.15 },
  { aurora: 0.98, fog: 0.0078, key: 0.92, tint: 0.32 },
  { aurora: 0.95, fog: 0.008, key: 0.86, tint: 0.5 },
  { aurora: 0.9, fog: 0.0082, key: 0.78, tint: 0.7 },
  { aurora: 0.95, fog: 0.0068, key: 0.72, tint: 0.92 },
];

export function sampleLight(story) {
  const i = Math.max(0, Math.min(SCENE_LIGHT.length - 1, Math.floor(story)));
  const j = Math.min(SCENE_LIGHT.length - 1, i + 1);
  const t = THREE.MathUtils.smoothstep(story - i, 0, 1);
  const a = SCENE_LIGHT[i];
  const b = SCENE_LIGHT[j];
  return {
    aurora: THREE.MathUtils.lerp(a.aurora, b.aurora, t),
    fog: THREE.MathUtils.lerp(a.fog, b.fog, t),
    key: THREE.MathUtils.lerp(a.key, b.key, t),
    tint: THREE.MathUtils.lerp(a.tint, b.tint, t),
  };
}

// ---------------------------------------------------------------------------
// Deterministic value noise (no dependency) used by terrain generation.
// ---------------------------------------------------------------------------
function hash(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) & 0xffff) / 0xffff;
}
function smooth(t) {
  return t * t * (3 - 2 * t);
}
export function noise2(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  const u = smooth(xf);
  const v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 5) {
  let amp = 0.5;
  let f = 1;
  let s = 0;
  for (let i = 0; i < oct; i++) {
    s += amp * noise2(x * f, y * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}
// Ridged noise for sharp rocky crests.
export function ridged(x, y, oct = 4) {
  let amp = 0.5;
  let f = 1;
  let s = 0;
  for (let i = 0; i < oct; i++) {
    const n = 1 - Math.abs(noise2(x * f, y * f) * 2 - 1);
    s += amp * n * n;
    f *= 2.1;
    amp *= 0.5;
  }
  return s;
}
