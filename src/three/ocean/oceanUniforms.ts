import * as THREE from "three";

// Uniforms written by the boat / lighthouse and read by the water shader.
export const oceanUniforms = {
  uWaveScale: { value: 1 },
  uBoatPos: { value: new THREE.Vector3() },
  uBoatDir: { value: new THREE.Vector2(0, -1) },
  uBoatSpeed: { value: 0 },
  uLightPos: { value: new THREE.Vector3(0, -100, 0) },
  uLight: { value: 0 },
};
