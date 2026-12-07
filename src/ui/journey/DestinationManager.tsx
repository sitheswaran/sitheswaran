import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { getPhase, onPhaseChange, type Phase } from "../../core/store";
import { DESTINATIONS, type PanelSide } from "../../journey/config";
import { scrollToDestination, scrollToStep } from "../../journey/JourneyController";
import { AboutPanel, ContactPanel, ExperiencePanel, IntroPanel, ProjectsPanel, SkillsPanel } from "./panels";

// ---------------------------------------------------------------------------
// DestinationManager: shows only the content of the destination the boat is
// moored at, one step at a time. Panels are fixed glass planes that
// materialise in depth (perspective + blur) — they never scroll with the page.
// ---------------------------------------------------------------------------

export function usePhase() {
  const [p, setP] = useState<Phase>(getPhase());
  useEffect(() => onPhaseChange(setP), []);
  return p;
}

const ease = [0.16, 1, 0.3, 1] as const;

function variants(side: PanelSide, reduce: boolean) {
  const dir = side === "right" ? 1 : side === "left" ? -1 : 0;
  if (reduce)
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.25 } },
      exit: { opacity: 0, transition: { duration: 0.2 } },
    };
  return {
    initial: { opacity: 0, rotateY: dir * -16, z: -160, x: dir * 40, filter: "blur(10px)" },
    animate: { opacity: 1, rotateY: dir * -4, z: 0, x: 0, filter: "blur(0px)", transition: { duration: 0.9, ease, delay: 0.18 } },
    exit: { opacity: 0, rotateY: dir * 10, z: -90, x: dir * -24, filter: "blur(8px)", transition: { duration: 0.4, ease } },
  };
}

export function StepControls({ dest, step }: { dest: number; step: number }) {
  const d = DESTINATIONS[dest];
  const last = step >= d.steps - 1;
  const next = () => (last ? scrollToDestination(Math.min(DESTINATIONS.length - 1, dest + 1)) : scrollToStep(dest, step + 1));
  return (
    <div className="step-controls">
      {d.steps > 1 && (
        <span className="step-controls__count label" aria-label={`Step ${step + 1} of ${d.steps}`}>
          <b>{String(step + 1).padStart(2, "0")}</b> / {String(d.steps).padStart(2, "0")}
        </span>
      )}
      <div className="step-controls__btns">
        {step > 0 && (
          <button className="icon-btn" onClick={() => scrollToStep(dest, step - 1)} aria-label="Previous">
            ←
          </button>
        )}
        {dest < DESTINATIONS.length - 1 && (
          <button className="btn btn--ghost" onClick={next}>
            {last ? `Sail to ${DESTINATIONS[dest + 1].title}` : "Next"} <span className="arrow" aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default function DestinationManager({ onOpenProject, webgl }: { onOpenProject: (slug: string) => void; webgl: boolean }) {
  const phase = usePhase();
  const reduce = !!useReducedMotion();
  const d = DESTINATIONS[phase.dest];
  let body: ReactNode = null;
  switch (d.id) {
    case "intro":
      body = <IntroPanel webgl={webgl} />;
      break;
    case "about":
      body = <AboutPanel step={phase.step} />;
      break;
    case "skills":
      body = <SkillsPanel step={phase.step} />;
      break;
    case "projects":
      body = <ProjectsPanel step={phase.step} onOpen={onOpenProject} />;
      break;
    case "experience":
      body = <ExperiencePanel step={phase.step} />;
      break;
    case "contact":
      body = <ContactPanel />;
      break;
  }
  const v = variants(d.side, reduce);
  return (
    <div className={`dest-layer dest-layer--${d.side}`} aria-live="polite">
      <AnimatePresence>
        {phase.shown && (
          <motion.section
            key={`${phase.dest}-${phase.step}`}
            className={`dest-panel dest-panel--${d.id}`}
            aria-label={`${d.title}${d.steps > 1 ? `, part ${phase.step + 1} of ${d.steps}` : ""}`}
            initial={v.initial}
            animate={v.animate}
            exit={v.exit}
            style={{ transformPerspective: 1400 }}
          >
            {body}
            {d.id !== "intro" && d.id !== "contact" && <StepControls dest={phase.dest} step={phase.step} />}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
