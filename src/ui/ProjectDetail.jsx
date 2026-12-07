import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { projects } from "../data/content";

// Case-study dialog. Opened via #work/<slug> so the browser back button and
// deep links work. Every project renders the same six sections from its
// `caseStudy` data; text in [square brackets] is a placeholder to replace.

const isTodo = (t) => typeof t === "string" && t.trim().startsWith("[");

/** Text that shows a "to fill in" style while it is still a placeholder. */
function Txt({ children, as: As = "p", className = "" }) {
  return <As className={`${className} ${isTodo(children) ? "is-todo" : ""}`.trim()}>{children}</As>;
}

function Section({ n, title, children }) {
  return (
    <section className="cs__section" aria-labelledby={`cs-${n}`}>
      <p className="cs__n label label--accent" aria-hidden="true">
        {String(n).padStart(2, "0")}
      </p>
      <div>
        <h3 id={`cs-${n}`} className="cs__h">
          {title}
        </h3>
        {children}
      </div>
    </section>
  );
}

function Gallery({ images, empty }) {
  if (!images?.length) return <p className="cs__empty is-todo">{empty}</p>;
  return (
    <ul className={`cs__gallery ${images.length === 1 ? "cs__gallery--one" : ""}`}>
      {images.map((im) => (
        <li key={im.src}>
          <img src={im.src} alt={im.alt} loading="lazy" decoding="async" width={1600} height={1000} />
        </li>
      ))}
    </ul>
  );
}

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
  const cs = p.caseStudy;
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

        <motion.article
          key={p.slug}
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="label label--accent">{p.category}</span>
          <h2 id="detail-title" className="display">
            {p.title}
          </h2>
          <p className="cs__subtitle muted">{p.subtitle}</p>

          <motion.div
            className="detail__hero"
            initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1], delay: 0.15 }}
          >
            <img src={p.image} alt={`${p.title} — ${p.subtitle}, cover screen`} width={1600} height={1000} decoding="async" />
          </motion.div>

          <p className="cs__lead">{p.description}</p>

          {cs && (
            <div className="cs">
              <Section n={1} title="Overview">
                <dl className="cs__facts">
                  <div className="cs__fact cs__fact--wide">
                    <dt>Problem</dt>
                    <Txt as="dd">{cs.overview.problem}</Txt>
                  </div>
                  <div className="cs__fact">
                    <dt>My role</dt>
                    <Txt as="dd">{cs.overview.role}</Txt>
                  </div>
                  <div className="cs__fact">
                    <dt>Timeline</dt>
                    <Txt as="dd">{cs.overview.timeline}</Txt>
                  </div>
                  <div className="cs__fact">
                    <dt>Tools</dt>
                    <dd>
                      <ul className="chips">
                        {cs.overview.tools.map((t) => (
                          <li key={t} className={isTodo(t) ? "is-todo" : ""}>
                            {t}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                  {p.detail?.status && (
                    <div className="cs__fact">
                      <dt>Status</dt>
                      <dd>{p.detail.status}</dd>
                    </div>
                  )}
                </dl>
              </Section>

              <Section n={2} title="Research & insights">
                <ul className="cs__list">
                  {cs.research.map((r, i) => (
                    <Txt as="li" key={r + i}>
                      {r}
                    </Txt>
                  ))}
                </ul>
                {cs.notes?.map((n) => (
                  <p key={n} className="muted">
                    {n}
                  </p>
                ))}
              </Section>

              <Section n={3} title="User flow">
                <ol className="flow">
                  {cs.userFlow.map((f, i) => (
                    <Txt as="li" key={f + i}>
                      {f}
                    </Txt>
                  ))}
                </ol>
              </Section>

              <Section n={4} title="Wireframes">
                <Gallery images={cs.wireframes} empty="[Add: wireframe images — add { src, alt } items to caseStudy.wireframes]" />
              </Section>

              <Section n={5} title="Final UI screens">
                <Gallery images={cs.screens} empty="[Add: final UI screens]" />
              </Section>

              <Section n={6} title="Outcome / what I learned">
                <Txt>{cs.outcome}</Txt>
              </Section>
            </div>
          )}

          {p.links?.length > 0 && (
            <div className="cs__links">
              {p.links.map((l) => (
                <a key={l.href} className="btn btn--primary" href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label} <span className="arrow" aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}

          <nav className="cs__pager" aria-label="Other case studies">
            <button className="btn" onClick={() => onNavigate(prev.slug)}>
              ← {prev.title}
            </button>
            <button className="btn" onClick={() => onNavigate(next.slug)}>
              {next.title} →
            </button>
          </nav>
        </motion.article>
      </div>
    </motion.div>
  );
}
