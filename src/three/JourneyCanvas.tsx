import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../core/store";
import { QUALITY, type Tier } from "../core/device";
import { sharedUniforms } from "./uniforms";
import { sampleLight } from "./world";
import { HAZE_HEX, SUN_COLOR, SUN_COLOR_DUSK, sunDirection } from "./sunset";
import AuroraSky from "./AuroraSky";
import { Stars } from "./Particles";
import AnimatedWater from "./ocean/AnimatedWater";
import DistantMountains from "./ocean/DistantMountains";
import SeaParticles from "./ocean/SeaParticles";
import { oceanUniforms } from "./ocean/oceanUniforms";
import MainBoat from "./boat/MainBoat";
import FollowCamera from "./boat/FollowCamera";
import AboutIsland from "./islands/AboutIsland";
import SkillsIsland from "./islands/SkillsIsland";
import ProjectIsland from "./islands/ProjectIsland";
import ExperienceLighthouse from "./islands/ExperienceLighthouse";
import ContactDestination from "./islands/ContactDestination";
import Gulls from "./Gulls";

// ---------------------------------------------------------------------------
// The one persistent WebGL canvas. Nothing here is mounted/unmounted per
// destination: the whole world exists at once and the journey state decides
// what the camera sees.
// ---------------------------------------------------------------------------

/** Small PMREM environment (sunset gradient + sun) so metal, glass and varnish reflect the evening. */
function SunsetEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const envScene = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `varying vec3 vD; void main(){
        float el = vD.y;
        vec3 sun = normalize(vec3(0.22, 0.06, -1.0));
        float sd = max(dot(vD, sun), 0.0);
        vec3 c = mix(vec3(0.9,0.45,0.22), vec3(0.3,0.18,0.24), smoothstep(0.0,0.25,el));
        c = mix(c, vec3(0.05,0.08,0.12), smoothstep(0.2,0.8,el));
        c = mix(c, vec3(0.12,0.08,0.09), smoothstep(0.0,-0.3,el));
        c += vec3(1.0,0.6,0.3) * pow(sd, 8.0) * 1.2 + vec3(2.0,1.6,1.1) * pow(sd, 200.0);
        gl_FragColor = vec4(c,1.0);
      }`,
    });
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat));
    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(envScene, 0.02);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Per-frame environment direction: time, sky brightness, sunset progress, fog, sun light. */
function SceneDirector({ reducedMotion }: { reducedMotion: boolean }) {
  const { scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useMemo(() => new THREE.Vector3(), []);
  const sunCol = useMemo(() => new THREE.Color(), []);
  useMemo(() => {
    scene.fog = new THREE.FogExp2(HAZE_HEX, 0.0075);
    scene.background = new THREE.Color(HAZE_HEX);
  }, [scene]);
  // dev-only inspection hook (lazy getter: no extra re-renders)
  const getThree = useThree((s) => s.get);
  useEffect(() => {
    if (import.meta.env.DEV) Object.defineProperty(window, "__three", { get: getThree, configurable: true });
  }, [getThree]);
  useEffect(() => {
    oceanUniforms.uWaveScale.value = reducedMotion ? 0.45 : 1;
  }, [reducedMotion]);
  useFrame(({ camera }, dt) => {
    sharedUniforms.uTime.value += Math.min(dt, 0.05) * (reducedMotion ? 0.3 : 1);
    const l = sampleLight(journey.route);
    sharedUniforms.uAurora.value = l.aurora;
    sharedUniforms.uTint.value = l.tint;
    sharedUniforms.uFogDensity.value = l.fog;
    (scene.fog as THREE.FogExp2).density = l.fog;
    // the key light IS the sun: same direction as the sky's sun disc, warmer as it sets
    sunDirection(l.tint, sun);
    sunCol.copy(SUN_COLOR).lerp(SUN_COLOR_DUSK, l.tint);
    if (key.current) {
      key.current.position.copy(camera.position).addScaledVector(sun, 200);
      key.current.target.position.copy(camera.position);
      key.current.target.updateMatrixWorld();
      key.current.color.copy(sunCol);
      key.current.intensity = 3.0 * l.key;
    }
    if (hemi.current) hemi.current.intensity = 1.0 * l.key;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={["#f0a58a", "#1b1a22", 1]} />
      <directionalLight ref={key} color="#ffb06e" intensity={3} />
      {/* cool fill from the blue side of the sky */}
      <directionalLight color="#5d7ea6" intensity={0.45} position={[-40, 30, 80]} />
      <ambientLight intensity={0.12} color="#c9a8a0" />
    </>
  );
}

/**
 * Frame-rate governor: watches real frame times and trades resolution for
 * smoothness. If frames run slow for a while the pixel ratio steps down; when
 * there is headroom again it steps back up. Hidden tabs are ignored.
 */
function FrameGovernor({ range }: { range: [number, number] }) {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ dpr: Math.min(range[1], window.devicePixelRatio || 1), avg: 1 / 60, slow: 0, fast: 0, cool: 0 });
  useEffect(() => {
    setDpr(st.current.dpr);
  }, [setDpr]);
  useFrame((_, dt) => {
    if (dt > 0.25 || document.hidden) return; // tab switch / throttled pane: not a real measurement
    const s = st.current;
    s.avg += (dt - s.avg) * 0.08;
    s.cool = Math.max(0, s.cool - dt);
    if (s.cool > 0) return;
    if (s.avg > 1 / 48) {
      s.slow += dt;
      s.fast = 0;
    } else if (s.avg < 1 / 58) {
      s.fast += dt;
      s.slow = 0;
    } else {
      s.slow = s.fast = 0;
    }
    const step = (next: number) => {
      next = Math.round(Math.min(range[1], Math.max(range[0], next)) * 100) / 100;
      if (next !== s.dpr) {
        s.dpr = next;
        setDpr(next);
      }
      s.slow = s.fast = 0;
      s.cool = 1.5;
    };
    if (s.slow > 1.2) step(s.dpr - 0.25);
    else if (s.fast > 5) step(s.dpr + 0.25);
  });
  return null;
}

function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3) onReady?.();
  });
  return null;
}

/** Sky, mountains, sea and air — the world the boat sails through. */
function OceanEnvironment({ tier, reducedMotion }: { tier: Tier; reducedMotion: boolean }) {
  const q = QUALITY[tier];
  return (
    <>
      <AuroraSky />
      <Stars count={Math.round(q.stars * 0.35)} />
      <DistantMountains segs={q.mountainSegs} />
      <AnimatedWater size={q.waterSize} segments={q.waterSeg} quality={q.waterDetail} />
      {!reducedMotion && <SeaParticles count={q.particles} />}
    </>
  );
}

export default function JourneyCanvas({
  tier,
  narrow,
  reducedMotion,
  onReady,
}: {
  tier: Tier;
  narrow: boolean;
  reducedMotion: boolean;
  onReady?: () => void;
}) {
  const q = QUALITY[tier];
  const interactive = tier === "desktop";
  return (
    <Canvas
      className="webgl"
      dpr={q.dpr as [number, number]}
      gl={{ antialias: tier !== "mobile", powerPreference: "high-performance", alpha: false }}
      camera={{ fov: narrow ? 60 : 46, near: 0.1, far: 1000, position: [0, 12, 30] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      aria-hidden="true"
    >
      <SceneDirector reducedMotion={reducedMotion} />
      <FrameGovernor range={[tier === "mobile" ? 0.75 : 0.85, q.dpr[1]]} />
      <SunsetEnvironment />
      <FollowCamera narrow={narrow} reducedMotion={reducedMotion} interactive={interactive} />
      <OceanEnvironment tier={tier} reducedMotion={reducedMotion} />
      <MainBoat interactive={interactive} reducedMotion={reducedMotion} lowPower={tier === "mobile"} />
      <Suspense fallback={null}>
        <AboutIsland reducedMotion={reducedMotion} />
        <SkillsIsland narrow={narrow} reducedMotion={reducedMotion} />
        <ProjectIsland reducedMotion={reducedMotion} />
        <ExperienceLighthouse reducedMotion={reducedMotion} />
        <ContactDestination narrow={narrow} reducedMotion={reducedMotion} interactive={interactive} />
        <Gulls reducedMotion={reducedMotion} />
      </Suspense>
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
