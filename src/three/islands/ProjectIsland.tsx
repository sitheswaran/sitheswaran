import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../../core/store";
import { moreProjects, projects } from "../../data/content";
import { PROJECTS } from "../../journey/layout";
import { scrollToStep } from "../../journey/JourneyController";
import { waveHeight } from "../ocean/waves";
import { Island, islandHeight, ledMaterial, metalMaterial, timberMaterial, useApproach, useLazyTexture, type IslandOpts } from "./islandKit";

// ---------------------------------------------------------------------------
// Project Island: a floating gallery. Each featured project is a large framed
// print (walnut frame, cream mount, brass picture light) on its own timber
// raft moored in an arc off the island's shore. Scrolling through the
// projects is scroll-linked: the exhibit in focus lifts, turns toward the
// camera, its picture light comes up and its print unrolls; a warm spotlight
// glides from raft to raft. Four smaller works stand on easels on the summit.
// ---------------------------------------------------------------------------

const OPTS: IslandOpts = {
  radius: 15,
  height: 6.2,
  seed: 11.3,
  stretch: 2.1,
  trees: 70,
  boulders: 24,
  clear: [
    { x: -4.5, z: 6.5, r: 3.2 },
    { x: -4.5, z: 1.5, r: 3.2 },
    { x: -4.5, z: -3.5, r: 3.2 },
    { x: -4.5, z: -8.5, r: 3.2 },
  ],
};
const getRoute = () => journey.route;
const DEST = 3;
const MORE_STEP = projects.length;

const printShader = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: null as THREE.Texture | null },
      uHas: { value: 0 },
      uReveal: { value: 0 },
      uFocus: { value: 0 },
      uPan: { value: 0 },
      uCover: { value: new THREE.Vector2(1, 1) },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uHas; uniform float uReveal; uniform float uFocus; uniform float uPan; uniform vec2 uCover;
      varying vec2 vUv;
      void main(){
        // slow scroll-linked parallax pan inside the print (zoomed 8% for headroom)
        float zoom = 1.08;
        vec2 uv = (vUv - 0.5) * uCover / zoom + 0.5;
        uv.x += uPan * 0.035 * uCover.x;
        vec3 img = uHas > 0.5 ? texture2D(uMap, uv).rgb : vec3(0.0);
        // blank print paper
        vec3 paper = vec3(0.80, 0.77, 0.71) * (0.92 + 0.08 * fract(sin(dot(floor(vUv * 300.0), vec2(12.9898, 78.233))) * 43758.5453));
        // the print unrolls from the top like a hanging banner
        float d = 1.0 - vUv.y;
        float edge = uReveal * 1.14 - 0.07;
        float m = smoothstep(edge, edge - 0.04, d);
        float r = (d - edge) * 24.0;
        float roll = exp(-r * r) * step(0.001, uReveal) * (1.0 - step(0.999, uReveal));
        vec3 col = mix(paper * 0.55, img, m);
        col *= 1.0 - roll * 0.55;
        // inactive works sit quieter and slightly desaturated
        float g = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(g), col, 0.55 + 0.45 * uFocus);
        col *= 0.5 + 0.5 * uFocus;
        // warm pool from the picture light above
        float px = abs(vUv.x - 0.5) * 1.6;
        float pool = exp(-(d * 1.5) * (d * 1.5)) * max(0.0, 1.0 - px * px);
        col += vec3(1.0, 0.72, 0.42) * pool * uFocus * 0.16;
        col *= 1.0 + pool * uFocus * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });

function plaqueTexture(num: string, title: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, "#c9a66b");
    grad.addColorStop(0.5, "#e3c78e");
    grad.addColorStop(1, "#a9844c");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "rgba(60,40,20,0.55)";
    g.lineWidth = 4;
    g.strokeRect(8, 8, 496, 112);
    g.fillStyle = "#3a2716";
    g.font = "700 54px Manrope, sans-serif";
    g.textBaseline = "middle";
    g.fillText(num, 30, 66);
    g.fillStyle = "#2a1c10";
    g.font = "600 34px Inter, sans-serif";
    let t = title;
    while (g.measureText(t).width > 360 && t.length > 4) t = t.slice(0, -2);
    if (t !== title) t = t.trimEnd() + "…";
    g.fillText(t, 120, 66);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return tex;
}

interface ExhibitProps {
  image: string;
  title: string;
  position: THREE.Vector3;
  yaw: number;
  width: number;
  height: number;
  step: number;
  floating: boolean;
  enabled: boolean;
  reducedMotion: boolean;
}

function Exhibit({ image, title, position, yaw, width: w, height: h, step, floating, enabled, reducedMotion }: ExhibitProps) {
  const tex = useLazyTexture(image, enabled);
  const print = useMemo(printShader, []);
  const metal = useMemo(metalMaterial, []);
  const timber = useMemo(timberMaterial, []);
  const walnut = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a281c", roughness: 0.55, metalness: 0.05 }), []);
  const mount = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e6dfd1", roughness: 0.9 }), []);
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b8925a", roughness: 0.35, metalness: 0.85 }), []);
  const lamp = useMemo(() => ledMaterial(0.3), []);
  const pontoon = useMemo(() => new THREE.MeshStandardMaterial({ color: "#26292b", roughness: 0.5, metalness: 0.2 }), []);
  const plaque = useMemo(() => (floating ? plaqueTexture(String(step + 1).padStart(2, "0"), title) : null), [floating, step, title]);
  useEffect(() => () => plaque?.dispose(), [plaque]);

  const raft = useRef<THREE.Group>(null);
  const mountRef = useRef<THREE.Group>(null);
  const focus = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useMemo(() => {
    print.uniforms.uMap.value = tex;
    print.uniforms.uHas.value = tex ? 1 : 0;
    if (tex?.image) {
      const r = tex.image.width / tex.image.height;
      const pr = w / h;
      print.uniforms.uCover.value.set(r > pr ? pr / r : 1, r > pr ? 1 : r / pr);
    }
  }, [tex, print, w, h]);

  // Ground height under grounded easels (summit gallery).
  const groundY = useMemo(() => {
    if (floating) return 0;
    const local = position.clone().sub(PROJECTS.island);
    return Math.max(-1.2, islandHeight(OPTS, local.x, local.z));
  }, [floating, position]);
  // grounded easels hold the print at eye height above the ground
  const panelY = floating ? position.y : h / 2 + 1.05;
  const postTop = panelY + h / 2 - 0.4;
  const postBase = floating ? 0.62 : 0;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const here = journey.dest === DEST && Math.abs(journey.route - DEST) < 1e-3;
    const cs = journey.camStep;
    // scroll-linked focus: 1 when the camera rests on this exhibit, easing out as it moves on
    const target = here ? THREE.MathUtils.clamp(1.15 - Math.abs(cs - step) * 1.15, 0, 1) : 0;
    const k = 1 - Math.exp(-dt * (reducedMotion ? 30 : 4));
    focus.current += (target - focus.current) * k;
    const f = focus.current;

    const u = print.uniforms;
    const reached = (here && cs > step - 0.6) || journey.route > DEST + 0.15;
    const kr = 1 - Math.exp(-dt * (reducedMotion ? 30 : 1.6));
    u.uReveal.value += ((tex && reached ? 1 : 0) - u.uReveal.value) * kr;
    u.uFocus.value = 0.25 + 0.75 * f;
    u.uPan.value = here ? THREE.MathUtils.clamp(cs - step, -1, 1) : 0;
    lamp.color.setRGB(1, 0.71, 0.42).multiplyScalar(0.12 + 1.3 * f);

    if (raft.current && floating) {
      const g = raft.current;
      if (reducedMotion) g.position.y = 0;
      else {
        const x = position.x;
        const z = position.z;
        g.position.y = waveHeight(x, z, t) * 0.85 - 0.05;
        g.rotation.x = (waveHeight(x, z + 1.2, t) - waveHeight(x, z - 1.2, t)) * -0.18;
        g.rotation.z = (waveHeight(x + 2, z, t) - waveHeight(x - 2, z, t)) * 0.12;
      }
    }
    if (mountRef.current) {
      const m = mountRef.current;
      m.position.y = panelY + f * 0.35;
      // turn gently toward the camera while in focus
      tmp.copy(state.camera.position);
      m.parent!.worldToLocal(tmp);
      const look = Math.atan2(tmp.x, tmp.z);
      m.rotation.y = THREE.MathUtils.clamp(look, -0.5, 0.5) * 0.45 * f;
      m.rotation.x = -0.04 - 0.03 * f;
      m.scale.setScalar(0.93 + 0.07 * f);
    }
  });

  const go = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    scrollToStep(DEST, step);
  };
  const fw = 0.16; // frame moulding width
  const mw = w + 0.6; // mount size
  const mh = h + 0.6;

  return (
    <group position={[position.x, floating ? 0 : groundY, position.z]} rotation={[0, yaw, 0]}>
      <group ref={raft}>
        {floating && (
          <>
            {/* twin pontoons */}
            {[-1, 1].map((s) => (
              <mesh key={s} material={pontoon} position={[0, 0.22, s * 1.05]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.36, w + 0.3, 4, 12]} />
              </mesh>
            ))}
            {/* plank deck */}
            {Array.from({ length: 7 }, (_, i) => (
              <mesh key={i} material={timber} position={[0, 0.6, -1.32 + i * 0.44]}>
                <boxGeometry args={[w + 1.4, 0.12, 0.4]} />
              </mesh>
            ))}
            {/* cleats */}
            {[-1, 1].map((s) => (
              <mesh key={s} material={metal} position={[s * (w / 2 + 0.4), 0.72, 1.3]}>
                <boxGeometry args={[0.36, 0.1, 0.1]} />
              </mesh>
            ))}
            {/* brass plaque on a low lectern at the deck front */}
            <group position={[0, 0.95, 1.05]} rotation={[-0.75, 0, 0]}>
              <mesh material={walnut} position={[0, 0, -0.03]}>
                <boxGeometry args={[2.3, 0.62, 0.05]} />
              </mesh>
              <mesh position={[0, 0, 0.002]}>
                <planeGeometry args={[2.16, 0.54]} />
                <meshStandardMaterial map={plaque ?? undefined} roughness={0.35} metalness={0.6} />
              </mesh>
            </group>
            <mesh material={metal} position={[0, 0.72, 1.12]}>
              <boxGeometry args={[0.08, 0.3, 0.08]} />
            </mesh>
          </>
        )}

        {/* steel posts on rafts; timber A-frame easels on land */}
        {floating && [-1, 1].map((s) => (
          <mesh key={s} material={metal} position={[s * w * 0.32, (postBase + postTop) / 2, -0.28]}>
            <boxGeometry args={[0.12, postTop - postBase, 0.12]} />
          </mesh>
        ))}
        {!floating && (
          <group>
            {/* two front legs leaning in, one rear leg */}
            {[-1, 1].map((s) => (
              <mesh key={s} material={timber} position={[s * w * 0.3, (panelY + h / 2 + 0.3) / 2, 0.1]} rotation={[-0.12, 0, s * -0.06]}>
                <boxGeometry args={[0.14, panelY + h / 2 + 0.4, 0.1]} />
              </mesh>
            ))}
            <mesh material={timber} position={[0, (panelY + h / 2) / 2, -0.95]} rotation={[0.38, 0, 0]}>
              <boxGeometry args={[0.12, panelY + h / 2 + 0.2, 0.1]} />
            </mesh>
            {/* ledge the print rests on, and a cross rail */}
            <mesh material={timber} position={[0, panelY - h / 2 - 0.38, 0.28]}>
              <boxGeometry args={[w * 0.75, 0.1, 0.34]} />
            </mesh>
            <mesh material={timber} position={[0, 0.55, 0.0]}>
              <boxGeometry args={[w * 0.66, 0.08, 0.08]} />
            </mesh>
          </group>
        )}

        {/* the framed print — this group lifts and turns with focus */}
        <group ref={mountRef} position={[0, panelY, 0]}>
          <mesh
            material={print}
            position={[0, 0, 0.06]}
            onClick={go}
            onPointerOver={() => document.body.classList.add("is-hovering-3d")}
            onPointerOut={() => document.body.classList.remove("is-hovering-3d")}
          >
            <planeGeometry args={[w, h]} />
          </mesh>
          <mesh material={mount} position={[0, 0, 0.03]}>
            <planeGeometry args={[mw, mh]} />
          </mesh>
          {/* walnut moulding */}
          <mesh material={walnut} position={[0, mh / 2 + fw / 2, 0.06]}>
            <boxGeometry args={[mw + fw * 2, fw, 0.2]} />
          </mesh>
          <mesh material={walnut} position={[0, -mh / 2 - fw / 2, 0.06]}>
            <boxGeometry args={[mw + fw * 2, fw, 0.2]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} material={walnut} position={[s * (mw / 2 + fw / 2), 0, 0.06]}>
              <boxGeometry args={[fw, mh, 0.2]} />
            </mesh>
          ))}
          <mesh material={walnut} position={[0, 0, -0.06]}>
            <boxGeometry args={[mw + fw * 2, mh + fw * 2, 0.06]} />
          </mesh>
          {/* brass picture light on a swan-neck arm */}
          <mesh material={brass} position={[0, mh / 2 + 0.3, 0.2]} rotation={[0.9, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.6, 6]} />
          </mesh>
          <group position={[0, mh / 2 + 0.5, 0.48]}>
            <mesh material={brass} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, w * 0.55, 12, 1, false, 0, Math.PI * 1.2]} />
            </mesh>
            <mesh material={lamp} position={[0, -0.06, 0.02]}>
              <boxGeometry args={[w * 0.52, 0.03, 0.08]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/** A warm spotlight that glides from raft to raft with the scroll. */
function GalleryLight() {
  const ref = useRef<THREE.PointLight>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const lift = useMemo(() => new THREE.Vector3(0, 2.2, 0), []);
  useFrame((_, dt) => {
    const l = ref.current;
    if (!l) return;
    const here = journey.dest === DEST && Math.abs(journey.route - DEST) < 0.6;
    const cs = THREE.MathUtils.clamp(journey.camStep, 0, projects.length - 1);
    const i = Math.floor(cs);
    const j = Math.min(projects.length - 1, i + 1);
    a.copy(PROJECTS.screen(i)).lerp(b.copy(PROJECTS.screen(j)), cs - i);
    a.addScaledVector(PROJECTS.normal, 3.2).add(lift);
    l.position.lerp(a, 1 - Math.exp(-dt * 5));
    const target = here && journey.camStep < MORE_STEP - 0.5 ? 22 : 0;
    l.intensity += (target - l.intensity) * (1 - Math.exp(-dt * 3));
  });
  return <pointLight ref={ref} color="#ffbf80" intensity={0} distance={16} decay={1.7} position={PROJECTS.screen(0).toArray()} />;
}

export default function ProjectIsland({ reducedMotion }: { reducedMotion: boolean }) {
  const near = useApproach(DEST, 1.2, getRoute);
  const nearMore = useApproach(DEST, 0.3, getRoute);
  return (
    <group>
      <Island position={PROJECTS.island} opts={OPTS} />
      {projects.map((p, k) => (
        <Exhibit
          key={p.slug}
          image={p.image.replace("scale-down-to=2048", "scale-down-to=1024")}
          title={p.title}
          position={PROJECTS.screen(k)}
          yaw={PROJECTS.exhibitYaw(k)}
          width={6.2}
          height={3.9}
          step={k}
          floating
          enabled={near}
          reducedMotion={reducedMotion}
        />
      ))}
      {moreProjects.map((p, k) => (
        <Exhibit
          key={p.title}
          image={p.image}
          title={p.title}
          position={PROJECTS.more(k)}
          yaw={PROJECTS.yaw}
          width={3.8}
          height={2.4}
          step={MORE_STEP}
          floating={false}
          enabled={nearMore}
          reducedMotion={reducedMotion}
        />
      ))}
      <GalleryLight />
    </group>
  );
}
