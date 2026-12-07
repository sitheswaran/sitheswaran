import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../../core/store";
import { profile } from "../../data/content";
import { ABOUT, STOP } from "../../journey/layout";
import {
  Island,
  LAMP_RGB,
  glassMaterial,
  islandHeight,
  metalMaterial,
  stoneMaterial,
  timberMaterial,
  useApproach,
  useLazyTexture,
  type IslandOpts,
} from "./islandKit";

// ---------------------------------------------------------------------------
// About Island: a wooded island with a wooden jetty out to the mooring. On
// the slope above the beach stands an outdoor gallery frame (timber posts,
// stone plinth, glass front) holding the portrait, flanked by two lamp
// posts. The portrait "develops" from the bottom as the boat arrives.
// ---------------------------------------------------------------------------

const PANEL_W = 4.2;
const PANEL_H = PANEL_W / 0.8;
const getRoute = () => journey.route;
const P_LOCAL = ABOUT.portrait.clone().sub(ABOUT.island); // portrait centre, island-local
// jetty heads from the island towards the mooring
const TO_STOP = STOP[1].clone().sub(ABOUT.island).setY(0).normalize();
const JETTY_FROM = 8.5;
const JETTY_TO = 17;
const jettyClear = Array.from({ length: 6 }, (_, i) => {
  const d = 4 + i * 1.6;
  return { x: TO_STOP.x * d, z: TO_STOP.z * d, r: 1.6 };
});
const OPTS: IslandOpts = {
  radius: 13,
  height: 4.2,
  seed: 3.1,
  plateau: 0.5,
  stretch: 1.1,
  trees: 30,
  boulders: 16,
  clear: [{ x: P_LOCAL.x, z: P_LOCAL.z, r: 4.6 }, ...jettyClear],
};

const portraitShader = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uMap: { value: null as THREE.Texture | null }, uReveal: { value: 0 }, uCover: { value: new THREE.Vector2(1, 1) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uReveal; uniform vec2 uCover; varying vec2 vUv;
      void main(){
        vec2 uv = (vUv - 0.5) * uCover + 0.5;
        vec4 tx = texture2D(uMap, uv);
        // cut-out portrait printed on a warm studio backdrop (soft vignette)
        vec2 q = vUv - vec2(0.5, 0.45);
        vec3 backdrop = mix(vec3(0.78, 0.7, 0.6), vec3(0.52, 0.44, 0.38), smoothstep(0.1, 0.75, length(q)));
        vec3 img = mix(backdrop, tx.rgb, tx.a);
        // develops from the bottom up, like a print in a tray
        float edge = uReveal * 1.25 - 0.12;
        float m = smoothstep(edge, edge - 0.14, vUv.y);
        vec3 paper = vec3(0.16, 0.13, 0.11);
        vec3 col = mix(paper, img, m);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });

function Jetty({ timber }: { timber: THREE.Material }) {
  const yaw = Math.atan2(TO_STOP.x, TO_STOP.z);
  const len = JETTY_TO - JETTY_FROM;
  const mid = (JETTY_FROM + JETTY_TO) / 2;
  const piles = useMemo(() => Array.from({ length: Math.floor(len / 1.7) + 1 }, (_, i) => -len / 2 + i * 1.7), [len]);
  return (
    <group position={[TO_STOP.x * mid, 0, TO_STOP.z * mid]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.62, 0]} material={timber}>
        <boxGeometry args={[1.7, 0.12, len]} />
      </mesh>
      {piles.map((z) =>
        [-0.78, 0.78].map((x) => (
          <mesh key={`${z}${x}`} position={[x, -0.2, z]} material={timber}>
            <cylinderGeometry args={[0.09, 0.11, 2, 6]} />
          </mesh>
        ))
      )}
    </group>
  );
}

function LampPost({ position, iron, bulb }: { position: [number, number, number]; iron: THREE.Material; bulb: THREE.Material }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.3, 0]} material={iron}>
        <cylinderGeometry args={[0.05, 0.07, 2.6, 6]} />
      </mesh>
      <mesh position={[0, 2.72, 0]} material={bulb}>
        <sphereGeometry args={[0.13, 12, 8]} />
      </mesh>
      <mesh position={[0, 2.9, 0]} material={iron}>
        <coneGeometry args={[0.22, 0.2, 8]} />
      </mesh>
    </group>
  );
}

export default function AboutIsland({ reducedMotion }: { reducedMotion: boolean }) {
  const near = useApproach(1, 1.3, getRoute);
  const tex = useLazyTexture(profile.portrait, near);
  const mats = useMemo(
    () => ({
      iron: metalMaterial(),
      timber: timberMaterial(),
      stone: stoneMaterial(),
      glass: glassMaterial(0.14),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(...LAMP_RGB).multiplyScalar(1.6), toneMapped: false }),
      portrait: portraitShader(),
    }),
    []
  );
  const ratio = tex?.image ? (tex.image as { width: number }).width / (tex.image as { height: number }).height : 0.8;

  useMemo(() => {
    mats.portrait.uniforms.uMap.value = tex;
    const pr = 0.8;
    mats.portrait.uniforms.uCover.value.set(ratio > pr ? pr / ratio : 1, ratio > pr ? 1 : ratio / pr);
  }, [tex, ratio, mats]);

  // the frame faces the mooring
  const faceYaw = useMemo(() => {
    const to = STOP[1].clone().add(new THREE.Vector3(-4, 0, 10)).sub(ABOUT.portrait);
    return Math.atan2(to.x, to.z);
  }, []);
  const ground = useMemo(() => islandHeight(OPTS, P_LOCAL.x, P_LOCAL.z), []);
  const bottom = P_LOCAL.y - PANEL_H / 2; // lower edge of the portrait
  const postH = P_LOCAL.y + PANEL_H / 2 + 0.5 - (ground - 0.3);

  useFrame((_, dt) => {
    const u = mats.portrait.uniforms;
    const target = tex ? (journey.route > 0.55 ? 1 : 0) : 0;
    u.uReveal.value += (target - u.uReveal.value) * (1 - Math.exp(-dt * (reducedMotion ? 20 : 1.1)));
  });

  return (
    <group position={ABOUT.island}>
      <Island position={new THREE.Vector3()} opts={OPTS} />
      <Jetty timber={mats.timber} />
      <group position={[P_LOCAL.x, 0, P_LOCAL.z]} rotation={[0, faceYaw, 0]}>
        {/* stone plinth from the ground up to the frame */}
        <mesh position={[0, (ground - 0.4 + bottom - 0.35) / 2, 0]} material={mats.stone}>
          <boxGeometry args={[PANEL_W + 1.8, Math.max(0.6, bottom - 0.35 - (ground - 0.4)), 1.3]} />
        </mesh>
        {/* timber posts + lintel */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (PANEL_W / 2 + 0.38), ground - 0.3 + postH / 2, 0]} material={mats.timber}>
            <boxGeometry args={[0.36, postH, 0.42]} />
          </mesh>
        ))}
        <mesh position={[0, P_LOCAL.y + PANEL_H / 2 + 0.38, 0]} material={mats.timber}>
          <boxGeometry args={[PANEL_W + 1.3, 0.34, 0.5]} />
        </mesh>
        {/* steel picture frame, print and glazing */}
        <mesh position={[0, P_LOCAL.y, -0.08]} material={mats.iron}>
          <boxGeometry args={[PANEL_W + 0.24, PANEL_H + 0.24, 0.1]} />
        </mesh>
        <mesh position={[0, P_LOCAL.y, -0.02]} material={mats.portrait}>
          <planeGeometry args={[PANEL_W, PANEL_H]} />
        </mesh>
        <mesh position={[0, P_LOCAL.y, 0.04]} material={mats.glass}>
          <planeGeometry args={[PANEL_W, PANEL_H]} />
        </mesh>
        <LampPost position={[-(PANEL_W / 2 + 1.6), ground - 0.2, 0.9]} iron={mats.iron} bulb={mats.bulb} />
        <LampPost position={[PANEL_W / 2 + 1.6, ground - 0.2, 0.9]} iron={mats.iron} bulb={mats.bulb} />
        <pointLight color="#ffc68a" intensity={10} distance={12} decay={2} position={[0, P_LOCAL.y, 3]} />
      </group>
    </group>
  );
}
