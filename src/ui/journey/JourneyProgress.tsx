import { useEffect, useRef, useState } from "react";
import { journey, onHoverTool } from "../../core/store";
import { DESTINATIONS, LAST } from "../../journey/config";
import { scrollToDestination } from "../../journey/JourneyController";
import { skillGroups } from "../../data/content";
import { usePhase } from "./DestinationManager";

// ---------------------------------------------------------------------------
// Journey progress: the route as a line with six ports. A small boat marker
// rides along it in real time (rAF, no React renders); each port is a button
// that sails the boat there.
// ---------------------------------------------------------------------------
export function JourneyProgress() {
  const phase = usePhase();
  const boat = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = journey.route / LAST;
      boat.current?.style.setProperty("--p", p.toFixed(4));
      fill.current?.style.setProperty("--p", p.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const d = DESTINATIONS[phase.dest];
  const status = phase.shown ? d.title : `Sailing to ${d.title}`;
  return (
    <nav className="voyage" aria-label="Journey progress">
      <div className="voyage__track">
        <span className="voyage__line" aria-hidden="true">
          <span ref={fill} className="voyage__fill" />
        </span>
        <span ref={boat} className="voyage__boat" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path d="M3 14h18l-3 5H6z" style={{ fill: "var(--accent)" }} />
            <path d="M8 13l2-6h5l2 6z" fill="#F2F0E9" opacity="0.9" />
          </svg>
        </span>
        <ol>
          {DESTINATIONS.map((dest, i) => (
            <li key={dest.id} style={{ ["--i" as string]: i / LAST }}>
              <button
                aria-label={`Sail to ${dest.title}`}
                aria-current={i === phase.dest && phase.shown ? "location" : undefined}
                className={i < phase.dest || (i === phase.dest && phase.shown) ? "is-visited" : ""}
                onClick={() => scrollToDestination(i)}
              >
                <i />
                <span className="voyage__name">{dest.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <span className="voyage__status label" aria-live="polite">
        <b>0{phase.dest + 1}</b> {status}
      </span>
    </nav>
  );
}

// Tooltip for the 3D tool tiles on the signboards (name, group, sourced detail).
const TOOL_INDEX = new Map<string, { group: string; detail?: string }>();
skillGroups.forEach((g) => g.tools.forEach((t) => TOOL_INDEX.set(t.name, { group: g.label, detail: "detail" in t ? (t.detail as string) : undefined })));

export function ToolTooltip() {
  const [name, setName] = useState<string | null>(null);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => onHoverTool(setName), []);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (el.current) el.current.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  const info = name ? TOOL_INDEX.get(name) : null;
  const from3d = typeof document !== "undefined" && document.body.classList.contains("is-hovering-3d");
  return (
    <div ref={el} className={`tooltip ${name && from3d ? "is-on" : ""}`} role="tooltip" aria-hidden={!name}>
      {name && info && (
        <>
          <span className="label label--accent">{info.group}</span>
          <strong>{name}</strong>
          {info.detail && <small>{info.detail}</small>}
        </>
      )}
    </div>
  );
}
