import { journey } from "../core/store";

// ---------------------------------------------------------------------------
// Adaptive colours. The interface takes its accent and glass tint from the
// scene: as the boat sails from golden hour into dusk, the accent warms from
// gold through amber to coral, and the panel glass drifts from the brand's
// forest green towards the dusky plum of the evening sky. Values are written
// to CSS custom properties, so every panel, button and indicator follows.
//
// The sunset curve mirrors SCENE_LIGHT[].tint in three/world.js (kept here
// as plain numbers so the UI bundle doesn't need three.js, and so the
// palette also adapts when WebGL is unavailable).
// ---------------------------------------------------------------------------

const TINT_AT_DEST = [0.0, 0.15, 0.32, 0.5, 0.7, 0.92];

type RGB = [number, number, number];
interface Stop {
  t: number;
  accent: RGB;
  accent2: RGB;
  tint: RGB; // panel highlight colour
  shade: RGB; // panel / scrim base colour
}

// Accents keep ≥ 7:1 contrast against the darkest panel shade.
const STOPS: Stop[] = [
  { t: 0.0, accent: [246, 182, 98], accent2: [234, 138, 88], tint: [26, 46, 36], shade: [8, 18, 15] },
  { t: 0.5, accent: [242, 162, 92], accent2: [224, 103, 90], tint: [38, 38, 36], shade: [13, 15, 15] },
  { t: 1.0, accent: [242, 140, 110], accent2: [206, 96, 122], tint: [40, 30, 46], shade: [14, 12, 20] },
];

const smooth = (x: number) => x * x * (3 - 2 * x);

export function sunsetTint(route: number) {
  const i = Math.max(0, Math.min(TINT_AT_DEST.length - 1, Math.floor(route)));
  const j = Math.min(TINT_AT_DEST.length - 1, i + 1);
  const f = smooth(Math.min(1, Math.max(0, route - i)));
  return TINT_AT_DEST[i] + (TINT_AT_DEST[j] - TINT_AT_DEST[i]) * f;
}

function mixRGB(a: RGB, b: RGB, f: number): RGB {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

export function paletteAt(t: number) {
  const k = t <= STOPS[1].t ? 0 : 1;
  const a = STOPS[k];
  const b = STOPS[k + 1];
  const f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  return {
    accent: mixRGB(a.accent, b.accent, f),
    accent2: mixRGB(a.accent2, b.accent2, f),
    tint: mixRGB(a.tint, b.tint, f),
    shade: mixRGB(a.shade, b.shade, f),
  };
}

const css = (c: RGB) => `${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}`;

/** Write the palette for sunset progress `t` to the root element. */
export function applyPalette(t: number, root: HTMLElement = document.documentElement) {
  const p = paletteAt(t);
  const s = root.style;
  s.setProperty("--accent-rgb", css(p.accent));
  s.setProperty("--accent", `rgb(${css(p.accent)})`);
  s.setProperty("--accent-dim", `rgb(${css(p.accent.map((v) => v * 0.8) as RGB)})`);
  s.setProperty("--accent-2-rgb", css(p.accent2));
  s.setProperty("--accent-2", `rgb(${css(p.accent2)})`);
  s.setProperty("--tint-rgb", css(p.tint));
  s.setProperty("--shade-rgb", css(p.shade));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", `rgb(${css(p.shade)})`);
}

/** Follow the journey: re-apply only when the sunset has moved noticeably. */
export function startAdaptivePalette() {
  let last = -1;
  let raf = 0;
  const tick = () => {
    const t = sunsetTint(journey.route);
    if (Math.abs(t - last) > 0.004) {
      last = t;
      applyPalette(t);
    }
    raf = requestAnimationFrame(tick);
  };
  tick();
  return () => cancelAnimationFrame(raf);
}
