import { motion, AnimatePresence } from "framer-motion";
import { SPLogo } from "./shared";

// Minimal, non-blocking loader (pointer-events: none). The HTML interface is
// already rendered underneath; this only covers the first moments while the
// 3D chunk streams in.
export default function Loader({ progress, done }) {
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="loader"
          role="status"
          aria-live="polite"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.65, 0, 0.35, 1] } }}
        >
          <div className="loader__inner">
            <SPLogo title="" aria-hidden="true" />
            <div className="loader__bar" aria-hidden="true">
              <motion.i animate={{ scaleX: progress }} initial={{ scaleX: 0 }} transition={{ duration: 0.4 }} />
            </div>
            <span className="label">Entering the universe · {Math.round(progress * 100)}%</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
