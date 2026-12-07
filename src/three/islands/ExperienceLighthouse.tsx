import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../../core/store";
import { LIGHTHOUSE } from "../../journey/layout";
import { oceanUniforms } from "../ocean/oceanUniforms";
import { Island, LAMP_RGB, glassMaterial, islandHeight, metalMaterial, stoneMaterial, type IslandOpts } from "./islandKit";

// ---------------------------------------------------------------------------
// Experience Lighthouse: a classic white-and-red masonry lighthouse on a
// rocky headland with a keeper's cottage. The lantern wakes up as the boat
// approaches and its beam sweeps the sea. The career timeline (learning →
// Fabevy → Kiluvai → Appstars) is told by four tower windows climbing
// towards the light: the active one glows brightest.
// ---------------------------------------------------------------------------

const DEST = 4;
const H = LIGHTHOUSE.height;
const R = LIGHTHOUSE.rock;
const R0 = 1.7; // tower radius at the base
const R1 = 1.05; // at the top
const radiusAt = (h: number) => R0 + (R1 - R0) * (h / H);
// behind the tower and to its left as seen from the shots, clear of the panel
const COTTAGE = new THREE.Vector3(-3.6, 0, -0.4);
const OPTS: IslandOpts = {
  radius: 9.5,
  height: R + 0.6,
  seed: 5.4,
  plateau: 0.42,
  beach: 0.04,
  trees: 7,
  boulders: 22,
  clear: [
    { x: 0, z: 0, r: 3.2 },
    { x: COTTAGE.x, z: COTTAGE.z, r: 3 },
  ],
};
// windows face the camera shots (they look from +x/+z)
const FACE = Math.atan2(1, 0.8);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const beamMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uOn: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: /* glsl */ `
      uniform float uOn; varying vec2 vUv;
      void main(){
        float a = pow(vUv.y, 2.2) * (0.35 + 0.65 * smoothstep(0.0, 0.3, vUv.y));
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        gl_FragColor = vec4(vec3(1.0, 0.88, 0.7) * a * uOn * 0.2 * (0.6 + 0.4 * edge), 1.0);
      }`,
  });

function Cottage({ y, lit }: { y: number; lit: THREE.MeshBasicMaterial }) {
  const m = useMemo(
    () => ({
      wall: new THREE.MeshStandardMaterial({ color: "#e6dfd2", roughness: 0.85 }),
      roof: new THREE.MeshStandardMaterial({ color: "#7d2a2c", roughness: 0.7 }),
      trim: new THREE.MeshStandardMaterial({ color: "#2b2a28", roughness: 0.6 }),
    }),
    []
  );
  // gable roof: a triangular prism running along the cottage's length (x)
  const roof = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.35, 0);
    s.lineTo(1.35, 0);
    s.lineTo(0, 1.05);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 3.7, bevelEnabled: false });
    g.translate(0, 0, -1.85);
    g.rotateY(Math.PI / 2);
    return g;
  }, []);
  return (
    <group position={[COTTAGE.x, y, COTTAGE.z]} rotation={[0, FACE + 0.5, 0]}>
      <mesh position={[0, 0.9, 0]} material={m.wall}>
        <boxGeometry args={[3.3, 1.8, 2.3]} />
      </mesh>
      <mesh geometry={roof} position={[0, 1.8, 0]} material={m.roof} />
      <mesh position={[1.0, 2.55, -0.35]} material={m.trim}>
        <boxGeometry args={[0.32, 0.9, 0.32]} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <mesh key={x} position={[x, 1.0, 1.16]} material={lit}>
          <planeGeometry args={[0.55, 0.65]} />
        </mesh>
      ))}
      <mesh position={[0, 0.65, 1.16]} material={m.trim}>
        <planeGeometry args={[0.6, 1.2]} />
      </mesh>
    </group>
  );
}

export default function ExperienceLighthouse({ reducedMotion }: { reducedMotion: boolean }) {
  const beam = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const ground = useMemo(() => islandHeight(OPTS, 0, 0), []);
  const cottageY = useMemo(() => islandHeight(OPTS, COTTAGE.x, COTTAGE.z), []);
  const footY = Math.min(ground, R) - 0.4;
  const mats = useMemo(() => {
    const windows = LIGHTHOUSE.markers.map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.1, 0.09), toneMapped: false }));
    return {
      white: new THREE.MeshStandardMaterial({ color: "#ebe5da", roughness: 0.72, metalness: 0, envMapIntensity: 0.6 }),
      red: new THREE.MeshStandardMaterial({ color: "#8e2630", roughness: 0.6, metalness: 0, envMapIntensity: 0.6 }),
      iron: metalMaterial(),
      stone: stoneMaterial(),
      lantern: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1d6"), toneMapped: false }),
      glass: glassMaterial(0.25),
      frame: new THREE.MeshStandardMaterial({ color: "#2b2a28", roughness: 0.5 }),
      cottageLit: new THREE.MeshBasicMaterial({ color: new THREE.Color(...LAMP_RGB).multiplyScalar(0.9), toneMapped: false }),
      beam: beamMaterial(),
      windows,
    };
  }, []);
  const posts = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), []);
  const mullions = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);
  const levels = useRef<number[]>(LIGHTHOUSE.markers.map(() => 0.15));
  const top = R + H; // gallery floor
  const lanternWorld = LIGHTHOUSE.lantern;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const on = smooth(DEST - 0.85, DEST - 0.15, journey.route);
    const flicker = reducedMotion ? 1 : 0.95 + 0.05 * Math.sin(t * 13) * Math.sin(t * 7.3);
    mats.lantern.color.setRGB(0.3, 0.28, 0.25).lerp(new THREE.Color(1.7, 1.55, 1.25), on).multiplyScalar(flicker);
    mats.beam.uniforms.uOn.value = on;
    if (lamp.current) lamp.current.intensity = on * 60;
    if (beam.current) beam.current.rotation.y = reducedMotion ? 0.8 : t * 0.45;
    oceanUniforms.uLightPos.value.copy(lanternWorld);
    oceanUniforms.uLight.value = on;

    const here = journey.dest === DEST && journey.shown;
    const k = 1 - Math.exp(-dt * 4);
    mats.windows.forEach((m, i) => {
      // step 0 = top window (current role), descending the tower
      const s = mats.windows.length - 1 - journey.step;
      const target = here ? (i === s ? 1.9 : i > s ? 0.9 : 0.25) : 0.15 + on * 0.5;
      const lv = (levels.current[i] = THREE.MathUtils.lerp(levels.current[i], target, k));
      m.color.setRGB(LAMP_RGB[0] * lv, LAMP_RGB[1] * lv, LAMP_RGB[2] * lv);
    });
  });

  return (
    <group position={LIGHTHOUSE.base}>
      <Island position={new THREE.Vector3()} opts={OPTS} />
      {/* stone footing, from the rock up to the tower */}
      <mesh position={[0, (footY + R) / 2, 0]} material={mats.stone}>
        <cylinderGeometry args={[R0 + 0.55, R0 + 0.8, R - footY + 0.2, 32]} />
      </mesh>
      {/* masonry tower: white with two red bands */}
      <mesh position={[0, R + H / 2, 0]} material={mats.white}>
        <cylinderGeometry args={[R1, R0, H, 40, 1]} />
      </mesh>
      {[0.3, 0.62].map((f) => (
        <mesh key={f} position={[0, R + H * f, 0]} material={mats.red}>
          <cylinderGeometry args={[radiusAt(H * (f + 0.07)) + 0.012, radiusAt(H * (f - 0.07)) + 0.012, H * 0.14, 40, 1]} />
        </mesh>
      ))}
      {/* door */}
      <mesh position={[Math.sin(FACE) * (R0 + 0.01), R + 0.85, Math.cos(FACE) * (R0 + 0.01)]} rotation={[0, FACE, 0]} material={mats.frame}>
        <planeGeometry args={[0.7, 1.5]} />
      </mesh>
      {/* timeline windows */}
      {LIGHTHOUSE.markers.map((h, i) => {
        const r = radiusAt(h) + 0.02;
        return (
          <group key={i} position={[Math.sin(FACE) * r, R + h, Math.cos(FACE) * r]} rotation={[0, FACE, 0]}>
            <mesh position={[0, 0, -0.006]} material={mats.frame}>
              <planeGeometry args={[0.5, 0.8]} />
            </mesh>
            <mesh material={mats.windows[i]}>
              <planeGeometry args={[0.38, 0.66]} />
            </mesh>
          </group>
        );
      })}
      {/* gallery deck + railing */}
      <mesh position={[0, top + 0.12, 0]} material={mats.iron}>
        <cylinderGeometry args={[1.75, 1.3, 0.24, 40]} />
      </mesh>
      {posts.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 1.65, top + 0.6, Math.sin(a) * 1.65]} material={mats.iron}>
          <cylinderGeometry args={[0.025, 0.025, 0.8, 5]} />
        </mesh>
      ))}
      <mesh position={[0, top + 1.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.iron}>
        <torusGeometry args={[1.65, 0.035, 6, 48]} />
      </mesh>
      {/* lantern room: glazing with iron mullions, lamp, red dome */}
      <mesh position={[0, top + 0.45, 0]} material={mats.red}>
        <cylinderGeometry args={[1.0, 1.05, 0.5, 32]} />
      </mesh>
      <mesh position={[0, top + 1.45, 0]} material={mats.glass}>
        <cylinderGeometry args={[0.92, 0.92, 1.5, 32, 1, true]} />
      </mesh>
      {mullions.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.93, top + 1.45, Math.sin(a) * 0.93]} material={mats.iron}>
          <boxGeometry args={[0.04, 1.5, 0.04]} />
        </mesh>
      ))}
      <mesh position={[0, top + 1.35, 0]} material={mats.lantern}>
        <sphereGeometry args={[0.42, 20, 14]} />
      </mesh>
      <mesh position={[0, top + 2.2, 0]} material={mats.red}>
        <sphereGeometry args={[1.02, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, top + 3.3, 0]} material={mats.iron}>
        <sphereGeometry args={[0.16, 12, 8]} />
      </mesh>
      <mesh position={[0, top + 3.75, 0]} material={mats.iron}>
        <cylinderGeometry args={[0.015, 0.02, 0.9, 4]} />
      </mesh>
      <Cottage y={cottageY - 0.1} lit={mats.cottageLit} />
      {/* sweeping beam (two opposite cones) */}
      <group ref={beam} position={[0, top + 1.35, 0]}>
        {[0, Math.PI].map((a) => (
          <mesh key={a} rotation={[0, a, Math.PI / 2]} position={[Math.cos(a) * 22, 0, -Math.sin(a) * 22]} material={mats.beam}>
            <coneGeometry args={[5.5, 44, 24, 1, true]} />
          </mesh>
        ))}
      </group>
      <pointLight ref={lamp} color="#ffe2b8" intensity={0} distance={60} decay={1.6} position={[0, top + 1.35, 0]} />
    </group>
  );
}
