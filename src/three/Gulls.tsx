import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../core/store";
import { STOP } from "../journey/layout";

// ---------------------------------------------------------------------------
// A small flock of seagulls wheeling over the boat's current stop. Each gull
// is a body plus two wings that flap, then glide, at their own rhythm.
// ---------------------------------------------------------------------------

const COUNT = 7;

function wingGeometry(side: number) {
  // a swept, tapered gull wing with a bent "wrist"
  const g = new THREE.BufferGeometry();
  const v = [0, 0, 0.12, 0, 0, -0.1, side * 0.55, 0.06, -0.12, side * 0.55, 0.06, -0.12, 0, 0, 0.12, side * 0.5, 0.06, 0.08, side * 0.5, 0.06, 0.08, side * 0.55, 0.06, -0.12, side * 1.05, -0.06, -0.3];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export default function Gulls({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<THREE.Group>(null);
  const birds = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        r: 9 + (i % 3) * 4 + Math.random() * 3,
        h: 9 + Math.random() * 6,
        speed: (0.16 + Math.random() * 0.08) * (i % 2 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
        flap: 6 + Math.random() * 2,
        glide: Math.random() * 10,
      })),
    []
  );
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#e9e4dc", roughness: 0.8 }),
      wing: new THREE.MeshStandardMaterial({ color: "#d8d3cb", roughness: 0.85, side: THREE.DoubleSide }),
      tip: new THREE.MeshStandardMaterial({ color: "#2a2725", roughness: 0.8, side: THREE.DoubleSide }),
    }),
    []
  );
  const geo = useMemo(() => ({ l: wingGeometry(-1), r: wingGeometry(1), body: new THREE.CapsuleGeometry(0.09, 0.42, 3, 6).rotateX(Math.PI / 2) }), []);
  const centre = useMemo(() => new THREE.Vector3(), []);
  const refs = useRef<{ g: THREE.Group | null; l: THREE.Mesh | null; r: THREE.Mesh | null }[]>([]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    // follow the boat's stop, interpolating between destinations while sailing
    const route = THREE.MathUtils.clamp(journey.route, 0, STOP.length - 1);
    const a = Math.floor(route);
    const b = Math.min(STOP.length - 1, a + 1);
    const target = STOP[a].clone().lerp(STOP[b], route - a);
    centre.lerp(target, centre.lengthSq() === 0 ? 1 : 1 - Math.exp(-dt * 0.6));
    birds.forEach((bd, i) => {
      const r = refs.current[i];
      if (!r?.g) return;
      const ang = bd.phase + t * bd.speed;
      const x = centre.x + Math.cos(ang) * bd.r;
      const z = centre.z - 14 + Math.sin(ang) * bd.r * 0.7;
      const y = bd.h + Math.sin(t * 0.5 + bd.phase) * 1.2;
      r.g.position.set(x, y, z);
      // heading along the circle, banked into the turn
      const dir = Math.sign(bd.speed);
      r.g.rotation.set(0, Math.atan2(-Math.sin(ang) * dir, Math.cos(ang) * 0.7 * dir), dir * 0.35);
      // flap for a while, then glide with wings held slightly up
      const cycle = (t + bd.glide) % 9;
      const flapping = !reducedMotion && cycle < 4;
      const w = flapping ? Math.sin(t * bd.flap) * 0.6 : 0.12;
      if (r.l) r.l.rotation.z = -w;
      if (r.r) r.r.rotation.z = w;
    });
  });

  return (
    <group ref={root}>
      {birds.map((_, i) => (
        <group
          key={i}
          ref={(g) => {
            refs.current[i] = { ...(refs.current[i] ?? { l: null, r: null }), g };
          }}
          scale={0.9}
        >
          <mesh geometry={geo.body} material={mats.body} />
          <mesh
            geometry={geo.l}
            material={mats.wing}
            ref={(m) => {
              refs.current[i] = { ...(refs.current[i] ?? { g: null, r: null }), l: m };
            }}
          >
            <mesh position={[-1.0, -0.06, -0.28]} material={mats.tip}>
              <sphereGeometry args={[0.06, 5, 4]} />
            </mesh>
          </mesh>
          <mesh
            geometry={geo.r}
            material={mats.wing}
            ref={(m) => {
              refs.current[i] = { ...(refs.current[i] ?? { g: null, l: null }), r: m };
            }}
          >
            <mesh position={[1.0, -0.06, -0.28]} material={mats.tip}>
              <sphereGeometry args={[0.06, 5, 4]} />
            </mesh>
          </mesh>
        </group>
      ))}
    </group>
  );
}
