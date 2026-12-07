import * as THREE from "three";

// ---------------------------------------------------------------------------
// Sunset palette shared by JS lighting and the GLSL sky (shaders.js).
// The voyage runs from golden hour (departure) to dusk (the horizon).
// ---------------------------------------------------------------------------

/** Sea-haze colour as displayed (sRGB components) — matches the sky below the horizon. */
export const HAZE_SRGB = new THREE.Vector3(0.36, 0.22, 0.24);
export const HAZE_HEX = "#5c383d";

/** Same formula as sunDir() in the sky shader. */
export function sunDirection(progress: number, out = new THREE.Vector3()) {
  const e = THREE.MathUtils.lerp(0.085, 0.012, progress);
  return out.set(0.22, e, -1).normalize();
}

export const SUN_COLOR = new THREE.Color("#ffb06e");
export const SUN_COLOR_DUSK = new THREE.Color("#ff7a52");
