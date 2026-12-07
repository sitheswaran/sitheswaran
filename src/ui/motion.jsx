import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

// ---------------------------------------------------------------------------
// Custom cursor (fine pointers only): an exact dot + a damped ring that
// grows over interactive elements and shows a label over project cards.
// Also gives every .btn / .icon-btn a magnetic pull.
// ---------------------------------------------------------------------------
export function Cursor() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState("idle"); // idle | link | view | down
  const [hidden, setHidden] = useState(true);
  const [labelText, setLabelText] = useState("View");
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 350, damping: 32, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 350, damping: 32, mass: 0.6 });
  const magnet = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine) and (hover: hover)");
    const set = () => setEnabled(mq.matches && !reduce);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, [reduce]);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-cursor");

    const release = () => {
      if (magnet.current) {
        magnet.current.style.transform = "";
        magnet.current = null;
      }
    };
    const onMove = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setHidden(false);
      const el = e.target.closest?.("a, button, [role=tab], [data-cursor]");
      const label = e.target.closest?.("[data-cursor]")?.getAttribute("data-cursor");
      if (label) setLabelText(label);
      const over3d = document.body.classList.contains("is-hovering-3d");
      setMode((m) => (m === "down" ? m : label ? "view" : el || over3d ? "link" : "idle"));

      // magnetic pull
      const mag = e.target.closest?.(".btn, .icon-btn, .menu-btn");
      if (mag !== magnet.current) release();
      if (mag) {
        magnet.current = mag;
        const r = mag.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        mag.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
      }
    };
    const onDown = () => setMode("down");
    const onUp = () => setMode("link");
    const onLeave = () => {
      setHidden(true);
      release();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      release();
    };
  }, [enabled, x, y]);

  if (!enabled) return null;
  const ringSize = mode === "view" ? 84 : mode === "link" ? 52 : mode === "down" ? 26 : 34;
  return (
    <>
      <motion.div className="cursor-ring" style={{ x: rx, y: ry, opacity: hidden ? 0 : 1 }} aria-hidden="true">
        <motion.div
          className={`cursor-ring__shape cursor-ring--${mode}`}
          animate={{ width: ringSize, height: ringSize }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
        >
          {mode === "view" && <span>{labelText}</span>}
        </motion.div>
      </motion.div>
      <motion.div className="cursor-dot" style={{ x, y, opacity: hidden || mode === "view" ? 0 : 1 }} aria-hidden="true" />
    </>
  );
}
