import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { journey, setPhase } from "../core/store";
import { DESTINATIONS, TOTAL_UNITS, destinationU, resolveJourney, stepU } from "./config";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// ---------------------------------------------------------------------------
// Master journey timeline.
// The page is one tall, empty "track". A single GSAP timeline, scrubbed by
// ScrollTrigger over that track, tweens one number — the journey position
// `u`. Everything else (boat, camera, lights, content) is derived from `u`
// through resolveJourney(), so scrolling backwards replays the voyage in
// reverse and nothing can ever jump: the boat only moves along the route.
// ---------------------------------------------------------------------------

interface Controller {
  timeline: gsap.core.Timeline;
  trigger: ScrollTrigger;
  reducedMotion: boolean;
  destroy(): void;
}

let current: Controller | null = null;

function apply(u: number) {
  const f = resolveJourney(u);
  journey.u = f.u;
  journey.route = f.route;
  journey.story = f.route;
  journey.dest = f.dest;
  journey.step = f.step;
  journey.camStep = f.camStep;
  journey.shown = f.shown;
  journey.progress = f.u / TOTAL_UNITS;
  setPhase({ dest: f.dest, step: f.step, shown: f.shown });
}

/** Snap points (as timeline progress): every content step of every stay. */
function snapPoints() {
  const pts: number[] = [];
  DESTINATIONS.forEach((d, i) => {
    for (let k = 0; k < d.steps; k++) pts.push(stepU(i, k) / TOTAL_UNITS);
  });
  pts.push(1);
  return pts;
}

export function createJourneyController({ track, reducedMotion }: { track: HTMLElement; reducedMotion: boolean }) {
  ScrollTrigger.config({ ignoreMobileResize: true });
  const proxy = { u: 0 };
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate: () => apply(proxy.u),
    scrollTrigger: {
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      // the scrub lag is what gives the boat its weight
      scrub: reducedMotion ? true : 1.4,
      invalidateOnRefresh: true,
      snap: reducedMotion
        ? undefined
        : { snapTo: snapPoints(), directional: true, duration: { min: 0.7, max: 1.6 }, delay: 0.45, ease: "sine.inOut", inertia: false },
    },
  });
  timeline.to(proxy, { u: TOTAL_UNITS, duration: TOTAL_UNITS });
  DESTINATIONS.forEach((d, i) => timeline.addLabel(d.id, destinationU(i)));
  apply(0);

  const trigger = timeline.scrollTrigger!;
  const stopPaging = installPaging();
  current = {
    timeline,
    trigger,
    reducedMotion,
    destroy() {
      stopPaging();
      timeline.scrollTrigger?.kill();
      timeline.kill();
      if (current === this) current = null;
    },
  };
  return current;
}

// ---------------------------------------------------------------------------
// Paged navigation: one wheel gesture (or one key press) = one step.
// A gesture is a burst of wheel events; after a move we stay locked until the
// sail finishes AND the wheel has been quiet for a moment, so trackpad
// inertia never skips a section.
// ---------------------------------------------------------------------------
const STEP_POINTS = snapPoints().map((p) => p * TOTAL_UNITS);
let pagingLockUntil = 0;
let lastWheel = 0;
let wheelAcc = 0;

function pageStep(dir: number) {
  const u = journey.u;
  const eps = 0.05;
  const target = dir > 0 ? STEP_POINTS.find((p) => p > u + eps) : [...STEP_POINTS].reverse().find((p) => p < u - eps);
  if (target === undefined) return;
  const dur = scrollToU(target);
  pagingLockUntil = performance.now() + (dur ?? 0.6) * 1000 + 120;
}

/** Can this element (or a parent) scroll further in the wheel direction? */
function canScrollInside(el: Element | null, dy: number) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (!/(auto|scroll)/.test(cs.overflowY) || n.scrollHeight <= n.clientHeight + 1) continue;
    if (dy > 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) return true;
    if (dy < 0 && n.scrollTop > 0) return true;
  }
  return false;
}

function installPaging() {
  const blocked = (t: EventTarget | null) =>
    t instanceof Element && (t.closest('[aria-modal="true"]') || document.body.style.overflow === "hidden");

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || blocked(e.target)) return; // pinch-zoom, case study, menu
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (Math.abs(dy) < Math.abs(e.deltaX)) return;
    if (e.target instanceof Element && canScrollInside(e.target, dy)) return; // let long panels scroll
    e.preventDefault();
    const now = performance.now();
    const quiet = now - lastWheel > 160;
    lastWheel = now;
    if (now < pagingLockUntil) {
      pagingLockUntil = Math.max(pagingLockUntil, now + 160); // swallow inertia tail
      return;
    }
    if (quiet) wheelAcc = 0;
    wheelAcc += dy;
    if (Math.abs(wheelAcc) < 24) return;
    pageStep(Math.sign(wheelAcc));
    wheelAcc = 0;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || blocked(e.target)) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName)) && e.key === " ") return;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    const next = ["ArrowDown", "PageDown", " "].includes(e.key) && !e.shiftKey;
    const prev = ["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
    if (!next && !prev) return;
    e.preventDefault();
    if (performance.now() < pagingLockUntil) return;
    pageStep(next ? 1 : -1);
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onKey);
  };
}

/** Sail to journey position `u` by scrolling the page: the boat travels there. Returns the duration in seconds. */
export function scrollToU(u: number): number | undefined {
  const c = current;
  if (!c) return;
  const st = c.trigger;
  const y = st.start + (u / TOTAL_UNITS) * (st.end - st.start);
  const dist = Math.abs(y - window.scrollY);
  if (c.reducedMotion) {
    window.scrollTo(0, y);
    return 0.3;
  }
  const duration = Math.min(3.2, Math.max(1.1, dist / (window.innerHeight * 4)));
  gsap.to(window, {
    scrollTo: { y, autoKill: false },
    duration,
    ease: "power2.inOut",
    overwrite: true,
  });
  return duration;
}

/** Jump straight to journey position `u` (no sail): used by the menu and "See my work". */
export function jumpToU(u: number) {
  const c = current;
  if (!c) return;
  const st = c.trigger;
  gsap.killTweensOf(window);
  window.scrollTo(0, st.start + (u / TOTAL_UNITS) * (st.end - st.start));
  c.timeline.progress(u / TOTAL_UNITS);
  pagingLockUntil = performance.now() + 500;
}
export const jumpToDestination = (i: number) => jumpToU(destinationU(i));

export const scrollToDestination = (i: number) => scrollToU(destinationU(i));
export const scrollToStep = (i: number, k: number) => scrollToU(stepU(i, k));

const ID_TO_DEST: Record<string, number> = { home: 0, intro: 0, about: 1, skills: 2, projects: 3, experience: 4, contact: 5 };
/** Navigation helper keyed by section id (keeps the old API used by the nav). */
export function scrollToSection(id: string, opts: { instant?: boolean } = {}) {
  const i = ID_TO_DEST[id];
  if (i === undefined) return;
  if (opts.instant) jumpToDestination(i);
  else scrollToDestination(i);
}
