import * as THREE from "three";

// Uniform objects shared by several materials (sky, water, particles…).
// Updated once per frame by <SceneDirector/>.
export const sharedUniforms = {
  uTime: { value: 0 },
  uAurora: { value: 1 },
  uTint: { value: 0 }, // sunset progress: 0 golden hour → 1 dusk
  // sRGB components (custom shaders write display values directly)
  uFogColor: { value: new THREE.Vector3(0.36, 0.22, 0.24) },
  uFogDensity: { value: 0.011 },
};
