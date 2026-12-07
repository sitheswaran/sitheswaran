import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { about, domains, education, experience, highlights, moreProjects, profile, projects, skillGroups, SOURCE_PORTFOLIO } from "../../data/content";
import { onHoverTool, setHoverTool } from "../../core/store";
import { jumpToDestination, scrollToDestination, scrollToStep } from "../../journey/JourneyController";
import ToolIcon from "../ToolIcon";
import { SPLogo } from "../shared";

// ---------------------------------------------------------------------------
// Destination panel contents. All text comes from data/content.js.
// ---------------------------------------------------------------------------

const ease = [0.16, 1, 0.3, 1] as const;

/** Children rise out of depth one after another (stagger inside a panel). */
function Stagger({ children, className, delay = 0.15 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      animate="shown"
      variants={{ shown: { transition: { staggerChildren: 0.07, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}
const item = {
  hidden: { opacity: 0, z: -60, filter: "blur(6px)" },
  shown: { opacity: 1, z: 0, filter: "blur(0px)", transition: { duration: 0.8, ease } },
};
const I = motion.div;

function Tag({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <I variants={item} className="scene-tag label label--accent">
      <span>{n}</span>
      <span className="muted">/</span>
      <span>{children}</span>
    </I>
  );
}

// --- 00 Intro -----------------------------------------------------------------
export function IntroPanel({ webgl }: { webgl: boolean }) {
  const reduce = useReducedMotion();
  const letters = (word: string, base: number) =>
    word.split("").map((ch, i) => (
      <span className="w" key={i} aria-hidden="true">
        <motion.span initial={reduce ? false : { y: "105%" }} animate={{ y: "0%" }} transition={{ duration: 1.1, ease, delay: base + i * 0.04 }}>
          {ch}
        </motion.span>
      </span>
    ));
  return (
    <div className="intro">
      {!webgl && (
        <div className="fallback-logo" aria-hidden="true">
          <SPLogo />
        </div>
      )}
      <Stagger delay={0.9}>
        <I variants={item} className="intro__top">
          <span className="status">
            <i aria-hidden="true" /> {profile.status}
          </span>
          <span className="label">{profile.location}</span>
        </I>
      </Stagger>
      <p className="display intro__name split" aria-hidden="true">
        <span className="nowrap">{letters("SITHESWARAN", 0.35)}</span> <span className="nowrap p">{letters("P.", 0.8)}</span>
      </p>
      <Stagger delay={1.05}>
        <I variants={item} className="intro__role">
          <strong>{profile.role.toUpperCase()}</strong>
          <span className="dot-accent" aria-hidden="true" />
          <span className="intro__tagline">{profile.tagline.toUpperCase()}</span>
        </I>
        <I variants={item}>
          <p className="intro__hook">{about.headline}</p>
          <p className="intro__line">{profile.journeyLine}</p>
        </I>
        <I variants={item}>
          <ul className="domains" aria-label="Product domains">
            {domains.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </I>
        <I variants={item} className="intro__ctas">
          <button className="btn btn--primary" onClick={() => scrollToDestination(1)}>
            Start the journey <span className="arrow" aria-hidden="true">→</span>
          </button>
          <button className="btn" onClick={() => jumpToDestination(3)}>
            See my work
          </button>
        </I>
      </Stagger>
      <div className="scroll-cue label" aria-hidden="true">
        Scroll to sail <i />
      </div>
    </div>
  );
}

// --- 01 About ----------------------------------------------------------------
export function AboutPanel({ step }: { step: number }) {
  const reduce = useReducedMotion();
  if (step === 0)
    return (
      <Stagger className="about">
        <Tag n="01">About · Who I am</Tag>
        <I variants={item}>
          <figure className="photo-box">
            <motion.img
              src={profile.photo}
              alt={`Portrait of ${profile.name}`}
              width={1254}
              height={1254}
              initial={reduce ? false : { scale: 1.18, clipPath: "inset(100% 0 0 0)" }}
              animate={{ scale: 1.04, clipPath: "inset(0% 0 0 0)" }}
              transition={{ duration: 1.4, ease, delay: 0.25 }}
            />
            <span className="photo-box__status">
              <i /> {profile.status}
            </span>
            <figcaption>
              <strong>{profile.name}</strong>
              <span>
                {profile.role} · {profile.location}
              </span>
            </figcaption>
          </figure>
        </I>
        <I variants={item}>
          <h2 className="h2 about__headline">{about.headline}</h2>
        </I>
        <I variants={item}>
          <p className="lead">{about.intro}</p>
        </I>
        <I variants={item}>
          <dl className="stats">
            {highlights.map((h) => (
              <div key={h.label}>
                <dt>{h.value}</dt>
                <dd>{h.label}</dd>
              </div>
            ))}
          </dl>
        </I>
        <I variants={item}>
          <blockquote className="quote">“{about.quote}”</blockquote>
        </I>
      </Stagger>
    );
  return (
    <Stagger className="about">
      <Tag n="01">How I work</Tag>
      <I variants={item}>
        <h2 className="h3 about__sub">From complex requirements to clear, buildable interfaces.</h2>
        <p className="body">{about.approach}</p>
      </I>
      <I variants={item}>
        <ol className="pillars">
          {about.pillars.map((p, i) => (
            <li key={p.title}>
              <span className="pillars__n">0{i + 1}</span>
              <div>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </I>
      <I variants={item}>
        <p className="label">Focus areas</p>
        <ul className="chips">
          {about.specialization.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </I>
    </Stagger>
  );
}

// --- 02 Skills ---------------------------------------------------------------
export function SkillsPanel({ step }: { step: number }) {
  const g = skillGroups[step];
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => onHoverTool(setHover), []);
  useEffect(() => () => setHoverTool(null), []);
  return (
    <Stagger className="skills">
      <Tag n="02">Toolkit · {g.tools.length} tools</Tag>
      <I variants={item}>
        <div className="tabs" role="tablist" aria-label="Tool groups">
          {skillGroups.map((sg, i) => (
            <button key={sg.id} role="tab" aria-selected={i === step} className="tab" onClick={() => scrollToStep(2, i)}>
              {sg.label}
            </button>
          ))}
        </div>
      </I>
      <I variants={item}>
        <h2 className="h2">{g.label}</h2>
        <p className="muted">{g.blurb}</p>
      </I>
      <I variants={item}>
        <ul className="toollist">
          {g.tools.map((t) => (
            <li
              key={t.name}
              className={hover === t.name ? "is-hover" : ""}
              onPointerEnter={() => setHoverTool(t.name)}
              onPointerLeave={() => setHoverTool(null)}
              onFocus={() => setHoverTool(t.name)}
              onBlur={() => setHoverTool(null)}
              tabIndex={0}
            >
              <span className="toollist__icon">
                <ToolIcon tool={t} />
              </span>
              <span className="toollist__text">
                <strong>{t.name}</strong>
                {"detail" in t && t.detail ? <small>{t.detail}</small> : <small className="muted">{g.label}</small>}
              </span>
            </li>
          ))}
        </ul>
      </I>
      <I variants={item}>
        <p className="hint label">Hover a logo on the signboard to inspect each tool</p>
      </I>
    </Stagger>
  );
}

// --- 03 Projects -------------------------------------------------------------
// Remember the last project step so transitions can follow the scroll direction.
let lastProjectStep = 0;

/** Words slide up (or down, when scrolling back) out of a mask, one after another. */
function MaskWords({ text, dir, delay = 0.18 }: { text: string; dir: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span className="mw" key={i}>
          <motion.span
            initial={reduce ? false : { y: dir >= 0 ? "110%" : "-110%", rotate: dir >= 0 ? 4 : -4 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{ duration: 0.9, ease, delay: delay + i * 0.06 }}
          >
            {w}
          </motion.span>
        </span>
      ))}
    </>
  );
}

export function ProjectsPanel({ step, onOpen }: { step: number; onOpen: (slug: string) => void }) {
  const reduce = useReducedMotion();
  const [dir] = useState(() => {
    const d = step === lastProjectStep ? 1 : Math.sign(step - lastProjectStep);
    lastProjectStep = step;
    return d;
  });
  const total = projects.length + 1;
  const progress = (
    <div className="proj-progress" aria-hidden="true">
      <motion.i
        initial={reduce ? false : { scaleX: Math.max(0, step - dir) / (total - 1) }}
        animate={{ scaleX: step / (total - 1) }}
        transition={{ duration: 1.1, ease }}
      />
    </div>
  );
  const dots = (
    <I variants={item} className="proj-dots" role="tablist" aria-label="Projects">
      {[...projects.map((p) => p.title), "More work"].map((t, i) => (
        <button key={t} role="tab" aria-selected={i === step} aria-label={t} onClick={() => scrollToStep(3, i)}>
          <i />
        </button>
      ))}
    </I>
  );
  if (step >= projects.length)
    return (
      <Stagger className="projects">
        <Tag n="03">More from the studio</Tag>
        {dots}
        {progress}
        <I variants={item}>
          <h2 className="h2">More work</h2>
          <p className="muted">Healthcare, transport, branding and nutrition — four more projects.</p>
        </I>
        <I variants={item}>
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
        </I>
      </Stagger>
    );
  const p = projects[step];
  const external = p.links?.[0];
  return (
    <Stagger className="projects">
      <motion.span
        className="proj-num"
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, y: dir >= 0 ? 60 : -60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease }}
      >
        {p.index}
      </motion.span>
      <Tag n="03">
        Project {p.index} / {String(projects.length).padStart(2, "0")}
      </Tag>
      {dots}
      {progress}
      <I variants={item}>
        <ul className="proj-tags" aria-label="Project type">
          {p.category.split(" · ").map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <h2 className="h2 projects__title" aria-label={p.title}>
          <span aria-hidden="true">
            <MaskWords text={p.title} dir={dir} />
          </span>
        </h2>
        <p className="projects__sub">{p.subtitle}</p>
      </I>
      <I variants={item}>
        {!p.detail?.journey && (
        <button className="proj-preview" onClick={() => onOpen(p.slug)} aria-label={`Open the ${p.title} case study`}>
          <motion.img
            src={p.image.replace("scale-down-to=2048", "scale-down-to=1024")}
            alt={`${p.title} — ${p.subtitle}, cover screen`}
            loading="lazy"
            decoding="async"
            width={640}
            height={400}
            initial={reduce ? false : { clipPath: dir >= 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", scale: 1.12 }}
            animate={{ clipPath: "inset(0 0 0 0%)", scale: 1 }}
            transition={{ duration: 1.1, ease, delay: 0.3 }}
          />
          <span className="proj-preview__hint">Case study <span aria-hidden="true">↗</span></span>
        </button>
        )}
        <p className="body">{p.description}</p>
      </I>
      {p.detail?.journey ? (
        <I variants={item}>
          <ol className="steps" aria-label="The core journey">
            {p.detail.journey.map((stepName) => (
              <li key={stepName}>{stepName}</li>
            ))}
          </ol>
          <p className="label tools-line">
            {p.detail.status} · Built with {p.detail.tools.join(", ")}
          </p>
        </I>
      ) : null}
      <I variants={item} className="projects__ctas">
        <button className="btn btn--primary" data-case={p.slug} onClick={() => onOpen(p.slug)}>
          Open case study <span className="arrow" aria-hidden="true">→</span>
        </button>
        {external && (
          <a className="btn" href={external.href} target="_blank" rel="noreferrer">
            Full case study <span className="arrow">↗</span>
          </a>
        )}
      </I>
    </Stagger>
  );
}

// --- 04 Experience -----------------------------------------------------------
// Steps start at the light (the current role) and descend the tower:
// AppStars → Kiluvai Tech → Fabevy Tech → Learning.
const TABS = [experience[0], experience[1], experience[2], null];
const TAB_LABELS = ["AppStars", "Kiluvai Tech", "Fabevy Tech", "Learning"];

export function ExperiencePanel({ step }: { step: number }) {
  const e = TABS[step];
  const timeline = (
    <I variants={item} className="climb" role="tablist" aria-label="Experience">
      {TAB_LABELS.map((m, i) => (
        <button
          key={m}
          role="tab"
          aria-selected={i === step}
          className={i === step ? "is-active" : i < step ? "is-past" : ""}
          onClick={() => scrollToStep(4, i)}
        >
          <i aria-hidden="true" /> {m}
        </button>
      ))}
    </I>
  );
  if (!e)
    return (
      <Stagger className="experience">
        <Tag n="04">The Lighthouse · Foundations</Tag>
        {timeline}
        <I variants={item}>
          <h2 className="h2">Where it started</h2>
          <p className="muted">From civil engineering to interface design — the foundations behind the work.</p>
        </I>
        <I variants={item}>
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
        </I>
      </Stagger>
    );
  return (
    <Stagger className="experience">
      <Tag n="04">The Lighthouse · {e.period}</Tag>
      {timeline}
      <I variants={item}>
        <p className="label label--accent">
          {e.period}
          {e.current ? " · Current" : ""}
        </p>
        <h2 className="h2">{e.role}</h2>
        <p className="projects__sub">{e.company}</p>
        <p className="muted small">{e.domain}</p>
      </I>
      <I variants={item}>
        <p className="body exp__summary">{e.summary}</p>
        {e.highlights && (
          <ul className="chips chips--accent">
            {e.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
      </I>
      <I variants={item}>
        <ul className="points">
          {[...e.points, ...Array(Math.max(0, 4 - e.points.length)).fill("[Add achievement]")].map((pt, i) => (
            <li key={pt + i} className={pt.startsWith("[") ? "is-todo" : undefined}>
              {pt}
            </li>
          ))}
        </ul>
      </I>
      <I variants={item}>
        <p className="label">{e.tools}</p>
      </I>
    </Stagger>
  );
}

// --- 05 Contact --------------------------------------------------------------
export function ContactPanel() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  const links = [
    { label: "LinkedIn", value: "Sitheswaran P.", href: profile.linkedin },
    { label: "Behance", value: "Behance profile", href: profile.behanceProfile },
    { label: "Resume", value: "Download résumé", href: profile.resume },
  ];
  return (
    <Stagger className="contact">
      <Tag n="05">Harbour · Let’s talk</Tag>
      <I variants={item}>
        <h2 className="display contact__title">
          LET’S CREATE
          <br />
          SOMETHING <span className="accent">MEANINGFUL.</span>
        </h2>
      </I>
      <I variants={item}>
        <p className="lead contact__lead">
          Have a product that needs to feel simple? I’m {profile.status.toLowerCase()} — let’s talk about what you’re building.
        </p>
      </I>
      <I variants={item} className="contact__ctas">
        <a className="btn btn--primary" href={`mailto:${profile.email}`}>
          Email me <span className="arrow" aria-hidden="true">→</span>
        </a>
        <button className="btn" onClick={copy} aria-live="polite">
          {copied ? "Copied ✓" : "Copy email"}
        </button>
      </I>
      <I variants={item}>
        <ul className="contact__links">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} target={l.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
                <span className="label">{l.label}</span>
                <span className="contact__value">{l.value}</span>
                <span className="arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </I>
      <I variants={item} className="contact__foot">
        <button className="btn" onClick={() => scrollToDestination(0)}>
          ← Sail back to the start
        </button>
        <span className="muted small">© {new Date().getFullYear()} {profile.name}</span>
      </I>
    </Stagger>
  );
}
