import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { projects, SOURCE_PORTFOLIO } from "../data/content";

// Project detail experience. Opened via #work/<slug> so the browser back
// button and deep links work.
export default function ProjectDetail({ slug, onClose, onNavigate }) {
  const reduce = useReducedMotion();
  const idx = projects.findIndex((p) => p.slug === slug);
  const p = projects[idx];
  const closeRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      // simple focus trap
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll("a[href], button");
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [slug]);

  if (!p) return null;
  const next = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];

  return (
    <motion.div
      ref={panelRef}
      className="detail"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="detail__inner">
        <div className="detail__bar">
          <span className="label">
            Case study · {p.index} / {String(projects.length).padStart(2, "0")}
          </span>
          <button ref={closeRef} className="btn" onClick={onClose} aria-label="Close case study">
            Close ✕
          </button>
        </div>

        <motion.div
          key={p.slug}
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="label label--accent">{p.category}</span>
          <h2 id="detail-title" className="display">
            {p.title}
          </h2>
          <p className="muted" style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", fontWeight: 600, margin: 0 }}>
            {p.subtitle}
          </p>

          <motion.div
            className="detail__hero"
            initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1], delay: 0.15 }}
          >
            <img src={p.image} alt={`${p.title} — project screenshot`} />
          </motion.div>

          <p style={{ fontSize: "1.15rem", maxWidth: "62ch" }}>{p.description}</p>

          {p.detail ? (
            <>
              <p className="label" style={{ margin: "24px 0 32px" }}>
                Status · <span style={{ color: "var(--text)" }}>{p.detail.status}</span>
              </p>
              <div style={{ marginBottom: 32 }}>
                <h3>User journey</h3>
                <ol className="flow">
                  {p.detail.flow.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ol>
              </div>
              <div className="detail__cols">
                <div>
                  <h3>UX research areas</h3>
                  <ul className="muted" style={{ paddingLeft: 18, margin: 0 }}>
                    {p.detail.research.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3>Process</h3>
                  <p className="muted" style={{ marginTop: 0 }}>
                    {p.detail.process}
                  </p>
                  <h3>Design direction</h3>
                  <p className="muted" style={{ marginTop: 0 }}>
                    {p.detail.direction}
                  </p>
                  <div className="chips">
                    {p.detail.tools.map((t) => (
                      <span className="chip" key={t}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="notice" style={{ marginTop: 24 }}>
              The full case study for this project hasn't been published yet. The screenshot and title above are from the current
              portfolio.
            </p>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 36 }}>
            {(p.links ?? [{ label: "View on current portfolio", href: `${SOURCE_PORTFOLIO}projects` }]).map((l) => (
              <a key={l.href} className="btn btn--primary" href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label} <span className="arrow" aria-hidden="true">↗</span>
              </a>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              marginTop: 64,
              paddingTop: 24,
              borderTop: "1px solid var(--border)",
              flexWrap: "wrap",
            }}
          >
            <button className="btn" onClick={() => onNavigate(prev.slug)}>
              ← {prev.title}
            </button>
            <button className="btn" onClick={() => onNavigate(next.slug)}>
              {next.title} →
            </button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
