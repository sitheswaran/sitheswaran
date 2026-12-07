// Single source of truth shared by the GSAP journey timeline (writer) and the
// WebGL scene + UI (readers). A plain mutable object: frame-rate systems read
// it directly inside useFrame / rAF; React only re-renders on discrete phase
// changes published through the tiny pub/sub below.

export interface JourneyState {
  /** Timeline position 0 → TOTAL_UNITS (written by the journey controller). */
  u: number;
  /** Boat position along the route in destination units 0 → 5. */
  route: number;
  /** Alias of `route`, kept for modules written against the scene index. */
  story: number;
  /** Whole-page scroll progress 0 → 1. */
  progress: number;
  dest: number;
  step: number;
  camStep: number;
  shown: boolean;
  /** Pointer in -1…1 (desktop) or gentle drag offset (touch). */
  pointer: { x: number; y: number };
  /** Tool currently hovered (3D tile or panel item), by name. */
  hoverTool: string | null;
  activeProject: number;
}

export const journey: JourneyState = {
  u: 0,
  route: 0,
  story: 0,
  progress: 0,
  dest: 0,
  step: 0,
  camStep: 0,
  shown: true,
  pointer: { x: 0, y: 0 },
  hoverTool: null,
  activeProject: 0,
};

if (import.meta.env?.DEV && typeof window !== "undefined") (window as any).__journey = journey;

// --- discrete phase (destination / step / content visibility) -------------
export interface Phase {
  dest: number;
  step: number;
  shown: boolean;
}
type PhaseListener = (p: Phase) => void;
const phaseListeners = new Set<PhaseListener>();
let phase: Phase = { dest: 0, step: 0, shown: true };

export function setPhase(next: Phase) {
  if (next.dest === phase.dest && next.step === phase.step && next.shown === phase.shown) return;
  phase = next;
  phaseListeners.forEach((fn) => fn(phase));
  setActiveScene(next.dest);
}
export const getPhase = () => phase;
export function onPhaseChange(fn: PhaseListener) {
  phaseListeners.add(fn);
  return () => {
    phaseListeners.delete(fn);
  };
}

// --- active destination (navigation highlight) ------------------------------
type SceneListener = (i: number) => void;
const listeners = new Set<SceneListener>();
let activeScene = 0;
export function setActiveScene(i: number) {
  if (i === activeScene) return;
  activeScene = i;
  listeners.forEach((fn) => fn(i));
}
export const getActiveScene = () => activeScene;
export function onSceneChange(fn: SceneListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// --- hovered tool (3D tile ↔ HTML list) -------------------------------------
type HoverListener = (name: string | null) => void;
const hoverListeners = new Set<HoverListener>();
export function setHoverTool(name: string | null) {
  if (journey.hoverTool === name) return;
  journey.hoverTool = name;
  hoverListeners.forEach((fn) => fn(name));
}
export function onHoverTool(fn: HoverListener) {
  hoverListeners.add(fn);
  return () => {
    hoverListeners.delete(fn);
  };
}
