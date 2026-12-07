import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { getTier, hasWebGL, prefersReducedMotion, type Tier } from "./core/device";
import { attachPointer } from "./core/pointer";
import { TOTAL_UNITS } from "./journey/config";
import { createJourneyController } from "./journey/JourneyController";
import { MainNavigation } from "./ui/Navigation";
import Loader from "./ui/Loader";
import { Cursor } from "./ui/motion";
import ProjectDetail from "./ui/ProjectDetail";
import DestinationManager from "./ui/journey/DestinationManager";
import { JourneyProgress, ToolTooltip } from "./ui/journey/JourneyProgress";
import { startAdaptivePalette } from "./ui/adaptivePalette";
import { profile } from "./data/content";
import Overview from "./ui/Overview";
import { useViewMode } from "./core/viewMode";

// 3D is code-split: the HTML interface renders immediately and the WebGL
// world streams in progressively.
const JourneyCanvas = lazy(() => import("./three/JourneyCanvas"));

function FallbackSky() {
  return (
    <div className="fallback-sky" aria-hidden="true">
      <svg className="ridge" viewBox="0 0 1200 400" preserveAspectRatio="none">
        <polygon fill="#1a1218" points="0,400 0,250 120,210 230,250 340,190 470,240 560,200 690,255 800,195 930,245 1040,210 1200,250 1200,400" />
        <rect x="0" y="300" width="1200" height="100" fill="#120f14" opacity="0.9" />
        <rect x="0" y="300" width="1200" height="2" fill="#f2a25c" opacity="0.25" />
      </svg>
    </div>
  );
}

// If WebGL fails at runtime (context creation, shader compile), fall back.
class GLBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: Error) {
    console.warn("WebGL scene disabled:", err?.message);
    this.props.onFail();
  }
  render() {
    return this.state.failed ? <FallbackSky /> : this.props.children;
  }
}

const readHash = () => {
  const m = window.location.hash.match(/^#work\/([\w-]+)/);
  return m ? m[1] : null;
};

export default function JourneyExperience() {
  const webglSupported = useMemo(hasWebGL, []);
  const [webgl, setWebgl] = useState(webglSupported);
  const [tier, setTier] = useState<Tier>(getTier);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 768);
  const reducedMotion = useMemo(prefersReducedMotion, []);
  const [progress, setProgress] = useState(0.15);
  const [ready, setReady] = useState(false);
  const [project, setProject] = useState<string | null>(readHash);
  const track = useRef<HTMLDivElement>(null);
  const { mode } = useViewMode();
  const journeyMode = mode === "journey";
  const show3D = webgl && journeyMode;

  // overview (quick view / 2D mode) is a normal scrolling page
  useEffect(() => {
    document.body.classList.toggle("is-overview", !journeyMode);
    window.scrollTo(0, 0);
  }, [journeyMode]);

  // loader stages: fonts → portrait → 3D first frame (with a hard timeout)
  useEffect(() => {
    let p = 0.15;
    const bump = (v: number) => {
      p = Math.max(p, v);
      setProgress(p);
    };
    document.fonts?.ready.then(() => bump(0.4));
    const img = new Image();
    img.onload = img.onerror = () => bump(0.6);
    img.src = profile.photo;
    const t = setTimeout(() => setReady(true), show3D ? 6000 : 900);
    if (!show3D) bump(1);
    return () => clearTimeout(t);
  }, [show3D]);

  const onGLReady = useCallback(() => {
    setProgress(1);
    setTimeout(() => setReady(true), 350);
  }, []);

  // the master journey timeline + pointer input
  useEffect(() => {
    if (!journeyMode || !track.current) return;
    window.scrollTo(0, 0);
    const ctl = createJourneyController({ track: track.current, reducedMotion });
    const detach = attachPointer();
    const stopPalette = startAdaptivePalette();
    return () => {
      ctl.destroy();
      detach();
      stopPalette();
    };
  }, [reducedMotion, journeyMode]);

  // tier changes on resize — rebuild quality only when crossing breakpoints
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        setTier(getTier());
        setNarrow(window.innerWidth < 768);
      }, 250);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // hash routing for the project case-study dialog
  useEffect(() => {
    const onHash = () => setProject(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const openProject = useCallback((slug: string) => {
    window.location.hash = `work/${slug}`;
  }, []);
  const closeProject = useCallback(() => {
    if (readHash()) history.replaceState(null, "", window.location.pathname + window.location.search);
    setProject(null);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".dest-panel [data-case]")?.focus());
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {!journeyMode ? null : webgl ? (
        <GLBoundary onFail={() => setWebgl(false)}>
          <Suspense fallback={<FallbackSky />}>
            <JourneyCanvas tier={tier} narrow={narrow} reducedMotion={reducedMotion} onReady={onGLReady} />
          </Suspense>
        </GLBoundary>
      ) : (
        <FallbackSky />
      )}
      {journeyMode && <div className="scrim" aria-hidden="true" />}
      <div className="grain" aria-hidden="true" />

      <MainNavigation />

      <main id="main" className={journeyMode ? "journey" : "overview-main"}>
        {journeyMode && <DestinationManager onOpenProject={openProject} webgl={webgl} />}
        <Overview visible={!journeyMode} />
      </main>
      {journeyMode && (
        <>
          {/* The scroll track: an empty, tall element whose scroll distance drives the voyage. */}
          <div ref={track} className="journey-track" style={{ height: `calc(${TOTAL_UNITS} * var(--unit) + 100vh)` }} aria-hidden="true" />
          <JourneyProgress />
          <ToolTooltip />
        </>
      )}
      <Cursor />

      <AnimatePresence>
        {project && <ProjectDetail key="detail" slug={project} onClose={closeProject} onNavigate={openProject} />}
      </AnimatePresence>

      <Loader progress={progress} done={ready} />
    </MotionConfig>
  );
}
