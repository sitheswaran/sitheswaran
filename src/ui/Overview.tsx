import { about, domains, education, experience, highlights, moreProjects, profile, projects, skillGroups } from "../data/content";
import { setMotionOff, setQuickView, useViewMode } from "../core/viewMode";

// ---------------------------------------------------------------------------
// The whole portfolio as one plain, semantic page.
// - Quick view / 2D mode: shown as a fast, static, scrolling page.
// - Cinematic mode: kept in the DOM but visually hidden (sr-only), so search
//   engines and screen readers always get every section — the 3D panels only
//   ever show one step at a time.
// Heading order: one h1 (name) → h2 per section → h3 per item.
// ---------------------------------------------------------------------------

export default function Overview({ visible }: { visible: boolean }) {
  const { motionOff } = useViewMode();
  // hidden copy: keep links out of the keyboard tab order
  const tab = visible ? undefined : -1;

  return (
    <div className={visible ? "overview" : "sr-only"} aria-label={visible ? undefined : "Full portfolio content"} role={visible ? undefined : "region"}>
      {visible && (
        <div className="overview__bar">
          <span className="label">{motionOff ? "2D mode · motion off" : "Quick view"}</span>
          <button
            className="btn"
            onClick={() => {
              if (motionOff) setMotionOff(false);
              else setQuickView(false);
            }}
          >
            {motionOff ? "Turn motion on" : "Back to the 3D journey"} <span className="arrow" aria-hidden="true">→</span>
          </button>
        </div>
      )}

      <header id="ov-home" className="ov-section ov-hero">
        <p className="label label--accent">
          {profile.status} · {profile.location}
        </p>
        <h1 className="display ov-hero__name">{profile.name}</h1>
        <p className="ov-hero__role">
          {profile.role} — {profile.tagline}
        </p>
        <p className="lead">{about.headline}</p>
        <p className="muted">{profile.journeyLine}</p>
        <ul className="domains" aria-label="Product domains">
          {domains.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <p className="ov-ctas">
          <a className="btn btn--primary" href={`mailto:${profile.email}`} tabIndex={tab}>
            Email me <span className="arrow" aria-hidden="true">→</span>
          </a>
          <a className="btn" href={profile.resume} target="_blank" rel="noreferrer" tabIndex={tab}>
            Résumé <span className="arrow" aria-hidden="true">↗</span>
          </a>
        </p>
      </header>

      <section id="ov-about" className="ov-section" aria-labelledby="ov-about-h">
        <h2 id="ov-about-h" className="h2">About</h2>
        <div className="ov-about">
          <img
            className="ov-about__photo"
            src={profile.photo}
            alt={`${profile.name}, ${profile.role}, in a brown jacket against a warm orange studio backdrop`}
            width={1254}
            height={1254}
            loading="lazy"
            decoding="async"
          />
          <div>
            <p className="lead">{about.intro}</p>
            <p>{about.approach}</p>
            <dl className="stats">
              {highlights.map((h) => (
                <div key={h.label}>
                  <dt>{h.value}</dt>
                  <dd>{h.label}</dd>
                </div>
              ))}
            </dl>
            <blockquote className="quote">“{about.quote}”</blockquote>
          </div>
        </div>
        <ul className="ov-grid">
          {about.pillars.map((p) => (
            <li key={p.title} className="ov-card">
              <h3>{p.title}</h3>
              <p className="muted">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="ov-skills" className="ov-section" aria-labelledby="ov-skills-h">
        <h2 id="ov-skills-h" className="h2">Skills & tools</h2>
        <ul className="ov-grid">
          {skillGroups.map((g) => (
            <li key={g.id} className="ov-card">
              <h3>{g.label}</h3>
              <p className="muted">{g.blurb}</p>
              <ul className="chips">
                {g.tools.map((t) => (
                  <li key={t.name}>{t.name}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section id="ov-projects" className="ov-section" aria-labelledby="ov-projects-h">
        <h2 id="ov-projects-h" className="h2">Projects</h2>
        <ul className="ov-projects">
          {projects.map((p) => (
            <li key={p.slug}>
              <article className="ov-card ov-project">
                <img
                  src={p.image.replace("scale-down-to=2048", "scale-down-to=1024")}
                  alt={`${p.title} — ${p.subtitle}, cover screen`}
                  width={1600}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                />
                <div>
                  <p className="label label--accent">
                    {p.index} · {p.category}
                  </p>
                  <h3>{p.title}</h3>
                  <p className="projects__sub">{p.subtitle}</p>
                  <p className="muted">{p.description}</p>
                  <a className="btn" href={`#work/${p.slug}`} tabIndex={tab}>
                    Open case study <span className="arrow" aria-hidden="true">→</span>
                  </a>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <h3 className="ov-sub">More work</h3>
        <ul className="more-list">
          {moreProjects.map((p) => (
            <li key={p.title}>
              <img src={p.image.replace("1024", "512")} alt={`${p.title} — cover image`} loading="lazy" decoding="async" width={96} height={60} />
              <div>
                <strong>{p.title}</strong>
                <small className="muted">{p.subtitle}</small>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="ov-experience" className="ov-section" aria-labelledby="ov-experience-h">
        <h2 id="ov-experience-h" className="h2">Experience</h2>
        <ul className="ov-timeline">
          {experience.map((e) => (
            <li key={e.company} className="ov-card">
              <p className="label label--accent">
                {e.period}
                {e.current ? " · Current" : ""}
              </p>
              <h3>
                {e.role} — {e.company}
              </h3>
              <ul className="points">
                {e.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <h3 className="ov-sub">Education & learning</h3>
        <ul className="edu">
          {education.map((ed) => (
            <li key={ed.title + ed.school}>
              <span className="label">{ed.period}</span>
              <strong>{ed.title}</strong>
              <span className="muted">
                {ed.school} · {ed.note}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section id="ov-contact" className="ov-section" aria-labelledby="ov-contact-h">
        <h2 id="ov-contact-h" className="h2">Contact</h2>
        <p className="lead">Have a product that needs to feel simple? I’m {profile.status.toLowerCase()} — let’s talk about what you’re building.</p>
        <ul className="contact__links">
          <li>
            <a href={`mailto:${profile.email}`} tabIndex={tab}>
              <span className="label">Email</span>
              <span className="contact__value">{profile.email}</span>
            </a>
          </li>
          <li>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" tabIndex={tab}>
              <span className="label">LinkedIn</span>
              <span className="contact__value">{profile.name}</span>
            </a>
          </li>
          <li>
            <a href={profile.behanceProfile} target="_blank" rel="noreferrer" tabIndex={tab}>
              <span className="label">Behance</span>
              <span className="contact__value">Behance profile</span>
            </a>
          </li>
          <li>
            <a href={profile.resume} target="_blank" rel="noreferrer" tabIndex={tab}>
              <span className="label">Résumé</span>
              <span className="contact__value">Download résumé</span>
            </a>
          </li>
        </ul>
        <p className="muted small">
          © {new Date().getFullYear()} {profile.name}
        </p>
      </section>
    </div>
  );
}
