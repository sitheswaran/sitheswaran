// ---------------------------------------------------------------------------
// Journey configuration — the single description of the voyage.
// Every system (scroll timeline, boat, camera, islands, overlays, progress UI)
// derives its behaviour from the tables below and from `resolveJourney(u)`.
// ---------------------------------------------------------------------------

import { projects } from "../data/content";

/** Project Island: one step per published project + the "More work" overview. */
const PROJECT_STEPS = projects.length + 1;

export type DestinationId = "intro" | "about" | "skills" | "projects" | "experience" | "contact";
export type PanelSide = "left" | "right" | "center";

export interface Destination {
  id: DestinationId;
  /** Navigation label. */
  label: string;
  /** Short title used by the progress indicator. */
  title: string;
  /** Number of content steps revealed while the boat is moored here. */
  steps: number;
  /** Scroll length of the stay, in journey units. */
  hold: number;
  /** Where the content panel sits on wide screens (the 3D subject sits opposite). */
  side: PanelSide;
  /** World XZ of the mooring point. */
  stop: [number, number];
}

/** Scroll units for travelling between two destinations. */
export const TRAVEL = 1.6;
/** Part of a stay used to establish the destination before content appears. */
export const ESTABLISH = 0.2;

export const DESTINATIONS: Destination[] = [
  { id: "intro", label: "Home", title: "Departure", steps: 1, hold: 1, side: "left", stop: [0, 0] },
  { id: "about", label: "About", title: "About Island", steps: 2, hold: 2, side: "left", stop: [8, -85] },
  { id: "skills", label: "Skills", title: "Tool Island", steps: 4, hold: 4, side: "right", stop: [-6, -170] },
  { id: "projects", label: "Projects", title: "Project Island", steps: PROJECT_STEPS, hold: PROJECT_STEPS, side: "left", stop: [6, -255] },
  { id: "experience", label: "Experience", title: "The Lighthouse", steps: 4, hold: 4, side: "right", stop: [-4, -340] },
  { id: "contact", label: "Contact", title: "The Horizon", steps: 1, hold: 1.4, side: "left", stop: [0, -420] },
];

export const LAST = DESTINATIONS.length - 1;

export type Segment =
  | { kind: "hold"; dest: number; start: number; end: number }
  | { kind: "travel"; from: number; to: number; start: number; end: number };

function buildSegments(): Segment[] {
  const out: Segment[] = [];
  let u = 0;
  DESTINATIONS.forEach((d, i) => {
    out.push({ kind: "hold", dest: i, start: u, end: u + d.hold });
    u += d.hold;
    if (i < LAST) {
      out.push({ kind: "travel", from: i, to: i + 1, start: u, end: u + TRAVEL });
      u += TRAVEL;
    }
  });
  return out;
}

export const SEGMENTS = buildSegments();
export const TOTAL_UNITS = SEGMENTS[SEGMENTS.length - 1].end;

/** Journey position (u) where the content of destination `i` is fully revealed. */
export function destinationU(i: number): number {
  const seg = SEGMENTS.find((s) => s.kind === "hold" && s.dest === i)!;
  return i === 0 ? 0 : seg.start + ESTABLISH + 0.15;
}
/** Journey position of step `k` inside destination `i`. */
export function stepU(i: number, k: number): number {
  const seg = SEGMENTS.find((s) => s.kind === "hold" && s.dest === i)!;
  return k === 0 ? destinationU(i) : seg.start + k + 0.3;
}

// Boat speed curve for travel segments: accelerates away, slows into port.
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface JourneyFrame {
  /** Raw timeline position 0 → TOTAL_UNITS. */
  u: number;
  /** Boat position along the route, in destination units (0 → LAST). */
  route: number;
  /** Destination the boat is moored at or heading towards. */
  dest: number;
  /** Discrete content step shown for `dest`. */
  step: number;
  /** Continuous camera step (eases between step shots). */
  camStep: number;
  /** True while the boat is moored and content may be revealed. */
  shown: boolean;
  /** 0 → 1 while travelling, -1 while moored. */
  travel: number;
}

export function resolveJourney(uIn: number): JourneyFrame {
  const u = Math.min(TOTAL_UNITS, Math.max(0, uIn));
  const seg = SEGMENTS.find((s) => u < s.end) ?? SEGMENTS[SEGMENTS.length - 1];
  if (seg.kind === "travel") {
    const t = (u - seg.start) / (seg.end - seg.start);
    const route = seg.from + easeInOut(t);
    const dest = t < 0.5 ? seg.from : seg.to;
    const step = t < 0.5 ? DESTINATIONS[seg.from].steps - 1 : 0;
    return { u, route, dest, step, camStep: step, shown: false, travel: t };
  }
  const d = DESTINATIONS[seg.dest];
  const h = u - seg.start;
  const k = Math.min(d.steps - 1, Math.floor(h));
  const frac = h - Math.floor(h);
  const camStep = k >= d.steps - 1 ? d.steps - 1 : k + smoothstep(0.55, 1, frac);
  const step = Math.min(d.steps - 1, Math.max(0, Math.floor(h + 0.22)));
  const shown = seg.dest === 0 || h >= ESTABLISH;
  return { u, route: seg.dest, dest: seg.dest, step, camStep, shown, travel: -1 };
}
