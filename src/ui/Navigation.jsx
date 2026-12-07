import { useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { scenes, profile } from "../data/content";
import { getActiveScene, onSceneChange } from "../core/store";
import { scrollToSection } from "../journey/JourneyController";
import { getViewMode, setMotionOff, setQuickView, useViewMode } from "../core/viewMode";
import { SPLogo } from "./shared";

export function useActiveScene() {
  const [i, setI] = useState(getActiveScene());
  useEffect(() => onSceneChange(setI), []);
  return i;
}

/** Go to a section: in the overview page scroll to it, in the journey jump or sail. */
function goTo(id, { instant = false } = {}) {
  if (getViewMode() === "overview") {
    const el = document.getElementById(`ov-${id}`);
    el?.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "start" });
    return;
  }
  scrollToSection(id, { instant });
}

export function MainNavigation() {
  const active = useActiveScene();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const { mode, motionOff, quickView } = useViewMode();
  const overview = mode === "overview";

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const go = (e, id, instant = false) => {
    e.preventDefault();
    setOpen(false);
    // wait one frame so body overflow is restored before scrolling
    requestAnimationFrame(() => goTo(id, { instant }));
  };

  return (
    <>
      <header className="nav">
        <a className="nav__logo" href="#home" onClick={(e) => go(e, "home", true)} aria-label={`${profile.name} — back to start`}>
          <SPLogo title="" aria-hidden="true" />
          <span>SITHESWARAN</span>
        </a>
        <nav aria-label="Primary">
          <LayoutGroup id="nav">
            <ul className="nav__links">
              {scenes.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={!overview && i === active} onClick={(e) => go(e, s.id)}>
                    {!overview && i === active && (
                      <motion.span
                        layoutId="nav-pill"
                        className="nav__pill"
                        transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.18, duration: 0.55 }}
                      />
                    )}
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </LayoutGroup>
        </nav>
        <div className="nav__right">
          {!motionOff && (
            <button className="nav__quick" onClick={() => setQuickView(!quickView)} aria-pressed={quickView}>
              {quickView ? "3D journey" : "Quick view"}
            </button>
          )}
          <a className="nav__resume" href={profile.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
          <a className="status status--link" href={`mailto:${profile.email}`} aria-label={`Available for new roles — email ${profile.email}`}>
            <i aria-hidden="true" /> Available
          </a>
          <button
            className="menu-btn"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span style={{ transform: open ? "translateY(3.25px) rotate(45deg)" : "none" }} />
            <span style={{ transform: open ? "translateY(-3.25px) rotate(-45deg)" : "none" }} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            className="mobile-menu"
            aria-label="Menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ol>
              {scenes.map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* menu items jump straight to their section */}
                  <a href={`#${s.id}`} onClick={(e) => go(e, s.id, true)} aria-current={!overview && i === active}>
                    <small>0{i + 1}</small> {s.label}
                  </a>
                </motion.li>
              ))}
            </ol>
            <div className="menu-extras">
              <a className="btn" href={profile.resume} target="_blank" rel="noreferrer">
                Résumé <span className="arrow" aria-hidden="true">↗</span>
              </a>
              {!motionOff && (
                <button
                  className="btn"
                  onClick={() => {
                    setOpen(false);
                    setQuickView(!quickView);
                  }}
                >
                  {quickView ? "Back to the 3D journey" : "Quick view · skip the journey"}
                </button>
              )}
              <button
                className="btn motion-toggle"
                role="switch"
                aria-checked={!motionOff}
                onClick={() => {
                  setOpen(false);
                  setMotionOff(!motionOff);
                }}
              >
                Motion: <b>{motionOff ? "off (2D mode)" : "on"}</b>
              </button>
            </div>
            <p className="label menu-email" style={{ marginTop: 28 }}>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </p>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
