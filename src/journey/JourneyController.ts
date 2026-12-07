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
  current = {
    timeline,
    trigger,
    reducedMotion,
    destroy() {
      timeline.scrollTrigger?.kill();
      timeline.kill();
      if (current === this) current = null;
    },
  };
  return current;
}

/** Sail to journey position `u` by scrolling the page: the boat travels there. */
export function scrollToU(u: number) {
  const c = current;
  if (!c) return;
  const st = c.trigger;
  const y = st.start + (u / TOTAL_UNITS) * (st.end - st.start);
  const dist = Math.abs(y - window.scrollY);
  if (c.reducedMotion) {
    window.scrollTo(0, y);
    return;
  }
  gsap.to(window, {
    scrollTo: { y, autoKill: true },
    duration: Math.min(3.6, Math.max(0.9, dist / (window.innerHeight * 4))),
    ease: "power2.inOut",
    overwrite: true,
  });
}

export const scrollToDestination = (i: number) => scrollToU(destinationU(i));
export const scrollToStep = (i: number, k: number) => scrollToU(stepU(i, k));

const ID_TO_DEST: Record<string, number> = { home: 0, intro: 0, about: 1, skills: 2, projects: 3, experience: 4, contact: 5 };
/** Navigation helper keyed by section id (keeps the old API used by the nav). */
export function scrollToSection(id: string) {
  const i = ID_TO_DEST[id];
  if (i !== undefined) scrollToDestination(i);
}
