// ---------------------------------------------------------------------------
// Ocean wave model. The SAME sum of directional waves is evaluated in the
// water vertex shader (GLSL) and on the CPU (for the boat's buoyancy), so the
// hull always sits exactly on the surface it is drawn on.
// ---------------------------------------------------------------------------

export interface Wave {
  dir: [number, number]; // normalised XZ direction
  len: number; // wavelength (world units)
  amp: number; // amplitude
  speed: number; // phase speed multiplier
}

const n = (x: number, z: number): [number, number] => {
  const l = Math.hypot(x, z);
  return [x / l, z / l];
};

export const WAVES: Wave[] = [
  { dir: n(0.3, -1), len: 26, amp: 0.34, speed: 1 },
  { dir: n(-0.7, -0.6), len: 15, amp: 0.18, speed: 1.1 },
  { dir: n(0.9, -0.25), len: 9.5, amp: 0.09, speed: 1.25 },
  { dir: n(-0.2, 1), len: 5.5, amp: 0.045, speed: 1.4 },
];

const G = 9.8;
const k = (w: Wave) => (Math.PI * 2) / w.len;
const omega = (w: Wave) => Math.sqrt(G * k(w)) * 0.55 * w.speed;

/** Height of the ocean surface at world (x, z) and time t. */
export function waveHeight(x: number, z: number, t: number, scale = 1): number {
  let h = 0;
  for (const w of WAVES) h += w.amp * Math.sin(k(w) * (w.dir[0] * x + w.dir[1] * z) - omega(w) * t);
  return h * scale;
}

/** GLSL version (constants are baked from the same table). */
export const WAVES_GLSL = /* glsl */ `
  uniform float uWaveScale;
  float waveH(vec2 p, float t, out vec2 grad){
    float h = 0.0; grad = vec2(0.0);
    ${WAVES.map((w, i) => {
      const kk = k(w).toFixed(5);
      const om = omega(w).toFixed(5);
      const dx = w.dir[0].toFixed(5);
      const dz = w.dir[1].toFixed(5);
      const a = w.amp.toFixed(5);
      return `{ float ph${i} = ${kk}*(${dx}*p.x + ${dz}*p.y) - ${om}*t;
        h += ${a}*sin(ph${i});
        grad += ${a}*${kk}*cos(ph${i})*vec2(${dx}, ${dz}); }`;
    }).join("\n    ")}
    h *= uWaveScale; grad *= uWaveScale;
    return h;
  }
`;
