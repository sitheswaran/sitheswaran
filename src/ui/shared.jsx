import { motion, useReducedMotion } from "framer-motion";

// 2D version of the custom SP monogram (same geometry as the 3D mark).
export function SPLogo({ title = "SP monogram", ...props }) {
  // S and P on a 2×3 grid; y is flipped for SVG.
  const S = "2,0 0.35,0 0,0.35 0,1.375 0.35,1.725 1.55,1.725 1.55,2.55 0,2.55 0,3 1.65,3 2,2.65 2,1.625 1.65,1.275 0.45,1.275 0.45,0.45 2,0.45";
  const P = "M0,3 L0.45,3 L0.45,1.725 L1.65,1.725 L2,1.375 L2,0.35 L1.65,0 L0,0 Z M0.45,1.275 L1.55,1.275 L1.55,0.45 L0.45,0.45 Z";
  return (
    <svg viewBox="-3.2 -3.4 6.4 6.8" role="img" aria-label={title} {...props}>
      <polygon
        points="0,-3.4 2.944,-1.7 2.944,1.7 0,3.4 -2.944,1.7 -2.944,-1.7"
        fill="none"
        style={{ stroke: "var(--accent)" }}
        strokeWidth="0.14"
        opacity="0.75"
      />
      <g transform="translate(-2.18,-1.5)">
        <polygon points={S} fill="#F2F0E9" />
      </g>
      <g transform="translate(0.18,-1.5)">
        <path d={P} fill="#F2F0E9" fillRule="evenodd" />
      </g>
    </svg>
  );
}

const ease = [0.16, 1, 0.3, 1];

// Staggered per-word headline reveal (masked).
export function SplitText({ text, as: Tag = "span", className = "", delay = 0, stagger = 0.06, once = true }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  const MTag = motion[Tag] ?? motion.span;
  // The observer sits on the (unclipped) wrapper; masked children animate via
  // variants. Observing the clipped words directly would never intersect.
  return (
    <MTag
      className={`split ${className}`}
      aria-label={text}
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once, amount: 0.4 }}
    >
      {words.map((w, i) => (
        <span className="w" key={i} aria-hidden="true">
          <motion.span
            variants={{ hidden: { y: "110%" }, shown: { y: "0%" } }}
            transition={{ duration: 0.9, ease, delay: delay + i * stagger }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </MTag>
  );
}

export function Reveal({ children, delay = 0, y = 28, className, as = "div", amount = 0.3 }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.9, ease, delay }}
    >
      {children}
    </M>
  );
}

export function SceneTag({ index, children }) {
  return (
    <div className="scene-tag label label--accent">
      <span>{index}</span>
      <span className="muted">/</span>
      <span>{children}</span>
    </div>
  );
}

export const Arrow = () => (
  <span className="arrow" aria-hidden="true">
    ↗
  </span>
);
