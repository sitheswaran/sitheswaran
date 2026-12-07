import * as THREE from "three";

// ---------------------------------------------------------------------------
// Procedural hull of a classic mahogany runabout (an original design, not a
// copy of any specific make). Lofted from cross sections: raked pointed bow,
// gentle sheer, wide transom. Bow points to -Z, waterline is y = 0.
// ---------------------------------------------------------------------------
export const LENGTH = 6.2;
export const BEAM = 1.05; // half beam
const STATIONS = 40;

/** s: 0 = transom (stern), 1 = stem (bow). */
export const zAt = (s: number) => LENGTH / 2 - s * LENGTH;
export function halfBeam(s: number) {
  if (s < 0.42) return BEAM * (0.9 + 0.1 * Math.sin((s / 0.42) * (Math.PI / 2)));
  return BEAM * Math.pow(Math.max(0, Math.cos(((s - 0.42) / 0.58) * (Math.PI / 2))), 0.85);
}
export const sheerAt = (s: number) => 0.62 + 0.3 * Math.pow(s, 2.3);
export const keelAt = (s: number) => -0.4 + 0.5 * Math.pow(s, 2.4);
/** Height of the chine (where the topsides meet the bottom). */
export const chineAt = (s: number) => 0.06 + 0.2 * Math.pow(s, 2);

/** Section outline for one side (x ≥ 0), from sheer down to keel, smooth flare. */
function section(s: number): [number, number][] {
  const hb = halfBeam(s);
  const sh = sheerAt(s);
  const ch = chineAt(s);
  const k = keelAt(s);
  const pts: [number, number][] = [];
  // topsides: 6 points with a little flare/tumblehome
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    const y = THREE.MathUtils.lerp(sh, ch, t);
    const flare = 1 - 0.05 * Math.sin(t * Math.PI) - 0.07 * t;
    pts.push([hb * flare, y]);
  }
  // bottom: deadrise V to the keel
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    pts.push([hb * 0.93 * (1 - t), THREE.MathUtils.lerp(ch, k, Math.pow(t, 0.8))]);
  }
  return pts; // index 0..5 topsides, 5..9 bottom (9 = keel)
}
const TOP_END = 5;

/** part: "top" (sheer → chine) or "bottom" (chine → keel). Smooth normals, UVs for planking. */
export function buildHullPart(part: "top" | "bottom") {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const range = part === "top" ? [0, TOP_END] : [TOP_END, 9];
  const per = (range[1] - range[0] + 1) * 2;
  for (let i = 0; i <= STATIONS; i++) {
    const s = i / STATIONS;
    const sec = section(s);
    const z = zAt(s);
    for (const side of [-1, 1]) {
      for (let j = range[0]; j <= range[1]; j++) {
        const [x, y] = sec[j];
        pos.push(x * side, y, z);
        const v = part === "top" ? (y - chineAt(s)) / (sheerAt(s) - chineAt(s)) : (j - range[0]) / (range[1] - range[0]);
        uv.push(s, v);
      }
    }
  }
  const cols = range[1] - range[0] + 1;
  for (let i = 0; i < STATIONS; i++) {
    for (let sideI = 0; sideI < 2; sideI++) {
      for (let j = 0; j < cols - 1; j++) {
        const a = i * per + sideI * cols + j;
        const b = (i + 1) * per + sideI * cols + j;
        if (sideI === 0) idx.push(a, b, b + 1, a, b + 1, a + 1);
        else idx.push(a, b + 1, b, a, a + 1, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Flat transom, planked like the topsides. */
export function buildTransom() {
  const sec = section(0);
  const shape = new THREE.Shape();
  const pts = [...sec.map(([x, y]) => new THREE.Vector2(x, y)), ...sec.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector2(-x, y))];
  shape.setFromPoints(pts);
  const g = new THREE.ShapeGeometry(shape);
  g.translate(0, 0, zAt(0) + 0.002);
  const p = g.attributes.position;
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) * 0.4 + 0.5, (p.getY(i) - chineAt(0)) / (sheerAt(0) - chineAt(0)));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Deck surface between the two sheer lines, with plank UVs (planks run fore-aft). */
export function buildDeck() {
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < STATIONS; i++) {
    const s0 = i / STATIONS;
    const s1 = (i + 1) / STATIONS;
    const crown = (x: number, s: number) => 0.05 * (1 - Math.pow(x / Math.max(halfBeam(s), 1e-3), 2)); // cambered deck
    const v = (s: number, side: number) => {
      const x = halfBeam(s) * 0.985 * side;
      pos.push(x, sheerAt(s) + crown(x, s) - 0.01, zAt(s));
      uv.push((x / BEAM) * 0.5 + 0.5, s * 2.2);
    };
    v(s0, -1); v(s1, 1); v(s1, -1);
    v(s0, -1); v(s0, 1); v(s1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** A line along the hull side (side = ±1) at a height below the sheer. */
export function hullLine(side: number, drop: number, from = 0.0, to = 0.97, inset = 1.0) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 50; i++) {
    const s = from + ((to - from) * i) / 50;
    pts.push(new THREE.Vector3(halfBeam(s) * inset * side + 0.012 * side, sheerAt(s) - drop, zAt(s)));
  }
  return new THREE.CatmullRomCurve3(pts);
}

/** Boot stripe just above the chine. */
export function bootLine(side: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 50; i++) {
    const s = (i / 50) * 0.93;
    pts.push(new THREE.Vector3(halfBeam(s) * 0.935 * side + 0.012 * side, chineAt(s) + 0.035, zAt(s)));
  }
  return new THREE.CatmullRomCurve3(pts);
}

// --- textures ----------------------------------------------------------------
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Varnished mahogany planking. horizontal = planks run along u (hull sides). */
export function mahoganyTexture(horizontal: boolean, seam = "#e9dcc2") {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  const planks = horizontal ? 7 : 10;
  const along = horizontal ? 1024 : 256;
  const across = horizontal ? 256 : 1024;
  if (!horizontal) {
    c.width = 256;
    c.height = 1024;
  }
  for (let i = 0; i < planks; i++) {
    const w = across / planks;
    const base = 0.75 + rnd(i) * 0.35;
    const r = Math.round(118 * base);
    const gg = Math.round(48 * base);
    const b = Math.round(26 * base);
    g.fillStyle = `rgb(${r},${gg},${b})`;
    if (horizontal) g.fillRect(0, i * w, along, w);
    else g.fillRect(i * w, 0, w, along);
    // grain streaks
    for (let k = 0; k < 40; k++) {
      g.globalAlpha = 0.08 + rnd(i * 50 + k) * 0.12;
      g.fillStyle = rnd(k + i) > 0.5 ? "#3a140a" : "#a0552c";
      const o = i * w + rnd(i * 31 + k) * w;
      if (horizontal) g.fillRect(0, o, along, 1 + rnd(k) * 1.5);
      else g.fillRect(o, 0, 1 + rnd(k) * 1.5, along);
    }
    g.globalAlpha = 1;
  }
  // caulked seams
  g.fillStyle = seam;
  for (let i = 1; i < planks; i++) {
    const o = (i / planks) * across;
    if (horizontal) g.fillRect(0, o - 1, along, 2);
    else g.fillRect(o - 1.5, 0, 3, along);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** The SP monogram as a badge (same geometry as the 3D / SVG mark). */
export function monogramTexture(fill = "#f4dca0", frame = "#c9a25a") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const S = [[2, 3], [0.35, 3], [0, 2.65], [0, 1.625], [0.35, 1.275], [1.55, 1.275], [1.55, 0.45], [0, 0.45], [0, 0], [1.65, 0], [2, 0.35], [2, 1.375], [1.65, 1.725], [0.45, 1.725], [0.45, 2.55], [2, 2.55]];
  const P = [[0, 0], [0.45, 0], [0.45, 1.275], [1.65, 1.275], [2, 1.625], [2, 2.65], [1.65, 3], [0, 3]];
  const PH = [[0.45, 1.725], [0.45, 2.55], [1.55, 2.55], [1.55, 1.725]];
  const u = 38;
  const cx = 128;
  const cy = 128;
  const tx = (x: number, ox: number) => cx + (x + ox) * u;
  const ty = (y: number) => cy - (y - 1.5) * u;
  const poly = (pts: number[][], ox: number) => {
    pts.forEach(([x, y], i) => (i ? g.lineTo(tx(x, ox), ty(y)) : g.moveTo(tx(x, ox), ty(y))));
    g.closePath();
  };
  const hex = (r: number) => {
    g.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
  };
  hex(122);
  g.fillStyle = "#2a1410";
  g.fill();
  g.strokeStyle = frame;
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = fill;
  g.beginPath();
  poly(S, -2.18);
  g.fill();
  g.beginPath();
  poly(P, 0.18);
  poly(PH, 0.18);
  g.fill("evenodd");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Small burgundy pennant with the monogram. */
export function pennantTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#721F2B";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(256, 80);
  g.lineTo(0, 160);
  g.closePath();
  g.fill();
  g.fillStyle = "#F2F0E9";
  g.font = "800 58px Manrope, Inter, sans-serif";
  g.textBaseline = "middle";
  g.fillText("SP", 18, 82);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
