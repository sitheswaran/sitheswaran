import { useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { scenes, profile } from "../data/content";
import { getActiveScene, onSceneChange } from "../core/store";
import { scrollToSection } from "../journey/JourneyController";
import { SPLogo } from "./shared";

export function useActiveScene() {
  const [i, setI] = useState(getActiveScene());
  useEffect(() => onSceneChange(setI), []);
  return i;
}

export function MainNavigation() {
  const active = useActiveScene();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const go = (e, id) => {
    e.preventDefault();
    setOpen(false);
    // wait one frame so body overflow is restored before scrolling
    requestAnimationFrame(() => scrollToSection(id));
  };

  return (
    <>
      <header className="nav">
        <a className="nav__logo" href="#home" onClick={(e) => go(e, "home")} aria-label={`${profile.name} — back to start`}>
          <SPLogo title="" aria-hidden="true" />
          <span>SITHESWARAN</span>
        </a>
        <nav aria-label="Primary">
          <LayoutGroup id="nav">
            <ul className="nav__links">
              {scenes.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={i === active} onClick={(e) => go(e, s.id)}>
                    {i === active && (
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
          <span className="status">
            <i aria-hidden="true" /> Available
          </span>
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
            aria-label="Mobile"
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
                  <a href={`#${s.id}`} onClick={(e) => go(e, s.id)} aria-current={i === active}>
                    <small>0{i + 1}</small> {s.label}
                  </a>
                </motion.li>
              ))}
            </ol>
            <p className="label" style={{ marginTop: 32 }}>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </p>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
