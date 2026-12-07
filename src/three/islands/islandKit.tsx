import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fbm, ridged } from "../world";
import { sharedUniforms } from "../uniforms";

// ---------------------------------------------------------------------------
// Shared island toolkit. Islands are natural terrain: a smooth-shaded
// heightfield with a sandy beach, grass on gentle slopes, bare rock on steep
// ones, plus instanced trees and shoreline boulders. Also: surf ring,
// real-world materials (stone, timber, steel, glass) and lazy textures.
// ---------------------------------------------------------------------------

const C_WET = new THREE.Color("#4a3f33");
const C_SAND = new THREE.Color("#a88d68");
const C_GRASS = new THREE.Color("#55602f");
const C_GRASS_DRY = new THREE.Color("#7a7340");
const C_FOREST = new THREE.Color("#33401f");
const C_ROCK = new THREE.Color("#6e665d");
const C_ROCK_DARK = new THREE.Color("#4a443e");

/** Circular area kept free of trees (island-local x/z). */
export interface Clearing {
  x: number;
  z: number;
  r: number;
}

export interface IslandOpts {
  radius: number;
  height: number;
  seed: number;
  stretch?: number; // elongation along z
  terraces?: number; // gently stepped slopes
  plateau?: number; // flat top fraction (for buildings / plinths)
  rings?: number;
  segs?: number;
  trees?: number;
  boulders?: number;
  clear?: Clearing[];
  /** Beach width as a fraction of the radius (0 = rocky cliffs into the sea). */
  beach?: number;
}

type Shape = (t: number, a: number) => THREE.Vector3;

/** Height field of an island in polar coordinates (t: 0 centre → 1 shore). */
function makeShape(o: IslandOpts): Shape {
  const stretch = o.stretch ?? 1;
  const beachW = o.beach ?? 0.16;
  const coastAt = (a: number) => 0.8 + 0.36 * fbm(Math.cos(a) * 1.3 + o.seed, Math.sin(a) * 1.3 + o.seed * 2, 4);
  return (t: number, a: number) => {
    const rad = o.radius * coastAt(a) * t;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad * stretch;
    const dome = Math.pow(Math.max(0, 1 - t * t), 0.8);
    const detail = 0.8 + 0.45 * ridged(x * 0.07 + o.seed, z * 0.07, 4);
    let y = o.height * dome * detail;
    if (o.plateau) {
      const top = o.height * (1 - o.plateau * 0.25);
      const k = 1 - THREE.MathUtils.smoothstep(t, o.plateau * 0.85, o.plateau * 1.15);
      y = THREE.MathUtils.lerp(y, Math.max(y * 0.7, top) + fbm(x * 0.3, z * 0.3, 2) * 0.15, k);
    }
    if (o.terraces) {
      const step = o.height / o.terraces;
      const q = y / step;
      const f = q - Math.floor(q);
      y = (Math.floor(q) + THREE.MathUtils.smoothstep(f, 0.35, 0.65)) * step * 0.6 + y * 0.4;
    }
    // beach shelf, then slip under the water
    const shelf = THREE.MathUtils.smoothstep(t, 0.86 - beachW, 0.86);
    const under = THREE.MathUtils.smoothstep(t, 0.86, 1.04);
    y = THREE.MathUtils.lerp(y, 0.3, shelf * (beachW > 0 ? 1 : 0.4)) - under * 2.4;
    y += fbm(x * 0.6 + o.seed, z * 0.6, 2) * 0.12;
    return new THREE.Vector3(x, y, z);
  };
}

/** Smooth-shaded terrain mesh with vertex colours by height and slope. */
export function buildIsland(o: IslandOpts) {
  const rings = o.rings ?? 26;
  const segs = o.segs ?? 84;
  const shape = makeShape(o);
  const pos: number[] = [];
  const idx: number[] = [];
  const centre = shape(0, 0);
  pos.push(centre.x, centre.y, centre.z);
  for (let r = 1; r <= rings; r++) {
    const t = Math.pow(r / rings, 0.85) * 1.06;
    for (let s = 0; s < segs; s++) {
      const p = shape(t, (s / segs) * Math.PI * 2);
      pos.push(p.x, p.y, p.z);
    }
  }
  const v = (r: number, s: number) => (r === 0 ? 0 : 1 + (r - 1) * segs + (s % segs));
  for (let s = 0; s < segs; s++) idx.push(0, v(1, s + 1), v(1, s));
  for (let r = 1; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      idx.push(v(r, s), v(r, s + 1), v(r + 1, s));
      idx.push(v(r, s + 1), v(r + 1, s + 1), v(r + 1, s));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();

  const n = g.getAttribute("normal");
  const col = new Float32Array(pos.length);
  const c = new THREE.Color();
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    const flat = n.getY(i);
    const nz = fbm(x * 0.25 + o.seed, z * 0.25, 3);
    c.copy(C_WET).lerp(C_SAND, THREE.MathUtils.smoothstep(y, -0.2, 0.42));
    const veg = THREE.MathUtils.smoothstep(y, 0.5, 1.15);
    tmp.copy(C_GRASS).lerp(C_GRASS_DRY, nz * 0.9).lerp(C_FOREST, THREE.MathUtils.smoothstep(nz, 0.45, 0.7) * 0.8);
    c.lerp(tmp, veg);
    const steep = 1 - THREE.MathUtils.smoothstep(flat, 0.55, 0.82);
    tmp.copy(C_ROCK).lerp(C_ROCK_DARK, fbm(x * 0.9, z * 0.9 + o.seed, 2));
    c.lerp(tmp, steep * THREE.MathUtils.smoothstep(y, 0.0, 0.5));
    c.multiplyScalar(0.85 + nz * 0.3);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return { geometry: g, shape };
}

export const terrainMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 });

/** Surface height of an island at island-local (x, z). */
export function islandHeight(o: IslandOpts, x: number, z: number) {
  const shape = makeShape(o);
  const st = o.stretch ?? 1;
  const a = Math.atan2(z / st, x);
  const target = Math.hypot(x, z / st);
  let lo = 0;
  let hi = 1.1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const p = shape(mid, a);
    if (Math.hypot(p.x, p.z / st) < target) lo = mid;
    else hi = mid;
  }
  return shape(lo, a).y;
}

// --- vegetation & boulders ------------------------------------------------------

function seeded(seed: number) {
  let s = Math.floor(Math.abs(seed) * 9973) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface TreeSpot {
  p: THREE.Vector3;
  s: number;
  kind: 0 | 1;
  rot: number;
  tint: number;
}

function scatterTrees(o: IslandOpts, shape: Shape): TreeSpot[] {
  const out: TreeSpot[] = [];
  const rnd = seeded(o.seed + 1.7);
  const want = o.trees ?? 0;
  let tries = 0;
  while (out.length < want && tries++ < want * 40) {
    const t = 0.12 + rnd() * 0.62;
    const a = rnd() * Math.PI * 2;
    const p = shape(t, a);
    if (p.y < 0.9) continue;
    const q = shape(t + 0.03, a);
    if (Math.abs(q.y - p.y) / Math.max(0.05, Math.hypot(q.x - p.x, q.z - p.z)) > 0.85) continue;
    if (o.clear?.some((c) => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < c.r * c.r)) continue;
    if (out.some((u) => u.p.distanceToSquared(p) < 1.7)) continue;
    out.push({ p, s: 0.7 + rnd() * 0.75, kind: rnd() < 0.6 ? 0 : 1, rot: rnd() * Math.PI * 2, tint: rnd() });
  }
  return out;
}

const hash1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Bake a simple height-based occlusion into vertex colours (darker low and inside). */
function shade(g: THREE.BufferGeometry, y0: number, y1: number, lo: number, rim = 0) {
  const p = g.getAttribute("position");
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const r = Math.hypot(p.getX(i), p.getZ(i));
    let c = lo + (1 - lo) * THREE.MathUtils.smoothstep(y, y0, y1);
    c *= 1 + rim * THREE.MathUtils.clamp(r - 0.3, 0, 1);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
const TREE = (() => {
  const trunk = new THREE.CylinderGeometry(0.07, 0.15, 1.5, 7);
  trunk.translate(0, 0.75, 0);
  shade(trunk, 0, 1.5, 0.7);
  // conifer: five ragged, drooping tiers of branches
  const tiers: THREE.BufferGeometry[] = [];
  for (let t = 0; t < 5; t++) {
    const r = 1.2 - t * 0.21;
    const h = 1.15 - t * 0.09;
    const c = new THREE.ConeGeometry(r, h, 14, 2);
    const p = c.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      if (y < -h / 2 + 1e-3) {
        // rim: branch tips stick out and droop by varying amounts
        const a = Math.round(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 14);
        const j = 0.78 + 0.42 * hash1(a + t * 17);
        p.setXYZ(i, x * j, y - 0.18 * j, z * j);
      }
    }
    c.computeVertexNormals();
    c.rotateY(t * 0.7);
    c.translate(0, 1.15 + t * 0.5 + h / 2, 0);
    tiers.push(c);
  }
  const conifer = shade(mergeGeometries(tiers)!, 0.7, 3.9, 0.45, 0.25);
  // broadleaf: a cluster of lumpy lobes
  const lobes: THREE.BufferGeometry[] = [];
  const L = [
    [0, 2.15, 0, 1.0],
    [0.62, 1.85, 0.2, 0.72],
    [-0.55, 1.9, -0.25, 0.75],
    [0.1, 1.8, -0.62, 0.68],
    [-0.2, 2.75, 0.15, 0.62],
    [0.25, 1.95, 0.6, 0.66],
  ];
  L.forEach(([x, y, z, r], n) => {
    const g = new THREE.SphereGeometry(1, 12, 9);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const k = 0.85 + 0.28 * fbm(vx * 2.1 + n * 3.3, vz * 2.1 + vy * 1.7, 3);
      p.setXYZ(i, vx * k * r + x, vy * k * r * 0.85 + y, vz * k * r + z);
    }
    g.computeVertexNormals();
    lobes.push(g);
  });
  const crown = shade(mergeGeometries(lobes)!, 1.2, 3.2, 0.5, 0.15);
  return { trunk, conifer, crown };
})();

function Trees({ spots }: { spots: TreeSpot[] }) {
  const meshes = useMemo(() => {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sc = new THREE.Vector3();
    const conif = spots.filter((s) => s.kind === 0);
    const broad = spots.filter((s) => s.kind === 1);
    const leaf = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.3, vertexColors: true });
    const bark = new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 1, vertexColors: true });
    const trunks = new THREE.InstancedMesh(TREE.trunk, bark, spots.length);
    const cones = new THREE.InstancedMesh(TREE.conifer, leaf, Math.max(1, conif.length));
    const crowns = new THREE.InstancedMesh(TREE.crown, leaf, Math.max(1, broad.length));
    cones.count = conif.length;
    crowns.count = broad.length;
    const col = new THREE.Color();
    const place = (m: THREE.InstancedMesh, i: number, s: TreeSpot, sy: number) => {
      e.set((s.tint - 0.5) * 0.06, s.rot, 0);
      q.setFromEuler(e);
      sc.set(s.s, s.s * sy, s.s);
      m4.compose(new THREE.Vector3(s.p.x, s.p.y - 0.12, s.p.z), q, sc);
      m.setMatrixAt(i, m4);
    };
    spots.forEach((s, i) => place(trunks, i, s, 1));
    conif.forEach((s, i) => {
      place(cones, i, s, 0.9 + s.tint * 0.35);
      cones.setColorAt(i, col.set("#24361e").lerp(new THREE.Color("#3f4a24"), s.tint * 0.6));
    });
    broad.forEach((s, i) => {
      place(crowns, i, s, 1);
      crowns.setColorAt(i, col.set("#3c4a22").lerp(new THREE.Color("#6a6a2e"), s.tint * 0.55));
    });
    [trunks, cones, crowns].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    return [trunks, cones, crowns];
  }, [spots]);
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
}

function Boulders({ o, shape }: { o: IslandOpts; shape: Shape }) {
  const mesh = useMemo(() => {
    const n = o.boulders ?? 0;
    const geo = new THREE.DodecahedronGeometry(1, 1);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const k = 0.75 + 0.4 * fbm(x * 1.3 + 7, y * 1.3 + z, 3);
      p.setXYZ(i, x * k, y * k * 0.7, z * k);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: "#56504a", roughness: 0.95, envMapIntensity: 0.3 });
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = n;
    const rnd = seeded(o.seed + 9.1);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const pt = shape(0.84 + rnd() * 0.16, a);
      const s = 0.35 + rnd() * rnd() * 1.4;
      q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd()));
      pt.y = Math.max(pt.y, -0.4) - s * 0.25;
      m4.compose(pt, q, new THREE.Vector3(s, s, s));
      m.setMatrixAt(i, m4);
    }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    return m;
  }, [o, shape]);
  return <primitive object={mesh} />;
}

export function Island({ position, opts, rotation = 0 }: { position: THREE.Vector3; opts: IslandOpts; rotation?: number }) {
  const built = useMemo(() => buildIsland(opts), [opts]);
  const spots = useMemo(() => scatterTrees(opts, built.shape), [opts, built]);
  const mat = useMemo(terrainMaterial, []);
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={built.geometry} material={mat} />
      {spots.length > 0 && <Trees spots={spots} />}
      {(opts.boulders ?? 0) > 0 && <Boulders o={opts} shape={built.shape} />}
      <ShoreFoam radius={opts.radius} stretch={opts.stretch ?? 1} />
    </group>
  );
}

// Surf ring where the beach meets the sea: soft white lace, breaking in sets.
const foamMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: sharedUniforms.uTime },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vP;
      void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float r = vUv.y;
        float a = atan(vP.z, vP.x);
        float sets = 0.5 + 0.5 * sin(a * 7.0 + uTime * 0.6) * sin(a * 3.0 - uTime * 0.37);
        float wash = 0.5 + 0.5 * sin(uTime * 0.9 + a * 2.0);
        float band = smoothstep(0.05, 0.3, r) * (1.0 - smoothstep(0.25 + 0.35 * sets * wash, 0.95, r));
        float lace = smoothstep(0.45, 0.8, n(vec2(a * 40.0, r * 9.0 - uTime * 0.3)));
        gl_FragColor = vec4(vec3(0.96, 0.9, 0.84), band * (0.35 + 0.65 * lace) * 0.5);
      }`,
  });

export function ShoreFoam({ radius, stretch }: { radius: number; stretch: number }) {
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(radius * 0.8, radius * 1.12, 96, 1);
    g.rotateX(-Math.PI / 2);
    g.scale(1, 1, stretch);
    return g;
  }, [radius, stretch]);
  const mat = useMemo(foamMat, []);
  return <mesh geometry={geo} material={mat} position={[0, 0.06, 0]} />;
}

// --- real-world materials ----------------------------------------------------

export const glassMaterial = (opacity = 0.18) =>
  new THREE.MeshPhysicalMaterial({
    color: "#a9b7ba",
    metalness: 0,
    roughness: 0.04,
    clearcoat: 1,
    envMapIntensity: 1.8,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

/** Powder-coated charcoal steel. */
export const metalMaterial = () => new THREE.MeshStandardMaterial({ color: "#2a2826", metalness: 0.75, roughness: 0.42, envMapIntensity: 1 });
/** Weathered timber. */
export const timberMaterial = () => new THREE.MeshStandardMaterial({ color: "#6b4a32", roughness: 0.85, metalness: 0 });
/** Dressed stone / concrete. */
export const stoneMaterial = () => new THREE.MeshStandardMaterial({ color: "#8a8178", roughness: 0.92, metalness: 0, envMapIntensity: 0.4 });
/** Warm practical light (lamps, LED strips). */
export const ledMaterial = (strength = 1.6) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb56b").multiplyScalar(strength), toneMapped: false });
/** Warm lamp colour as RGB, for per-frame intensity changes. */
export const LAMP_RGB: [number, number, number] = [1.0, 0.71, 0.42];

// ---------------------------------------------------------------------------
// Lazy textures: only start downloading when `enabled` turns true (the boat
// is approaching), never retry a failed URL, and decode images off the main
// thread where supported so arriving at an island doesn't hitch.
// ---------------------------------------------------------------------------
const cache = new Map<string, Promise<THREE.Texture | null>>();

function fallbackLoad(url: string): Promise<THREE.Texture | null> {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  return new Promise((resolve) => {
    loader.load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        resolve(t);
      },
      undefined,
      () => resolve(null)
    );
  });
}

function decode(url: string): Promise<THREE.Texture | null> {
  if (typeof createImageBitmap !== "function" || typeof fetch !== "function") return fallbackLoad(url);
  return fetch(url, { mode: "cors", referrerPolicy: "no-referrer" })
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
    .then((b) => createImageBitmap(b, { imageOrientation: "flipY" }))
    .then((bmp) => {
      const t = new THREE.Texture(bmp as unknown as HTMLImageElement);
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t as THREE.Texture | null;
    })
    .catch(() => fallbackLoad(url));
}

export function loadTexture(url: string) {
  let p = cache.get(url);
  if (!p) {
    p = decode(url);
    cache.set(url, p);
  }
  return p;
}

export function useLazyTexture(url: string | undefined, enabled: boolean) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!url || !enabled || tex) return;
    let alive = true;
    loadTexture(url).then((t) => alive && setTex(t));
    return () => {
      alive = false;
    };
  }, [url, enabled, tex]);
  return tex;
}

/** True once the boat has come within `range` route units of destination `i` (latches). */
export function useApproach(i: number, range: number, route: () => number) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return;
    let raf = 0;
    const tick = () => {
      if (route() > i - range) setNear(true);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, range, near, route]);
  return near;
}
