import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../../core/store";
import { CONTACT } from "../../journey/layout";
import SPMonogram from "../SPMonogram";
import { waveHeight } from "../ocean/waves";
import { LAMP_RGB, ledMaterial, metalMaterial, stoneMaterial, timberMaterial } from "./islandKit";

// ---------------------------------------------------------------------------
// The harbour: the voyage ends at a stone breakwater with a timber pier.
// The SP monogram is the harbour sign, set on a stone plinth at the pier
// head, with channel buoys (red to port, green to starboard) marking the way in.
// ---------------------------------------------------------------------------

const DEST = 5;
const GATE_HALF = 6.8; // monogram frame radius ≈ 3.6 × 1.5

function Buoy({ x, z, color, phase }: { x: number; z: number; color: string; phase: number }) {
  const ref = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = ref.current;
    if (!g) return;
    const wx = g.parent ? g.parent.position.x + x : x;
    const wz = g.parent ? g.parent.position.z + z : z;
    g.position.y = waveHeight(wx, wz, t) - 0.2;
    g.rotation.z = Math.sin(t * 0.9 + phase) * 0.08;
    g.rotation.x = Math.cos(t * 0.7 + phase) * 0.06;
    if (lamp.current) lamp.current.emissiveIntensity = 0.4 + 2.6 * Math.max(0, Math.sin(t * 2.2 + phase)) ** 6;
  });
  return (
    <group ref={ref} position={[x, 0, z]}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.55, 0.75, 0.9, 16]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.82, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.08, 16]} />
        <meshStandardMaterial color="#e9e4da" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.08, 0.34, 1.5, 4]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.45, 0]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial ref={lamp} color={color} emissive={color} emissiveIntensity={1} />
      </mesh>
    </group>
  );
}

function LampPost({ x, z, lampMat, post }: { x: number; z: number; lampMat: THREE.Material; post: THREE.Material }) {
  return (
    <group position={[x, 1.05, z]}>
      <mesh material={post} position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 3.2, 8]} />
      </mesh>
      <mesh material={post} position={[0, 3.3, 0]}>
        <coneGeometry args={[0.32, 0.3, 8]} />
      </mesh>
      <mesh material={lampMat} position={[0, 3.08, 0]}>
        <sphereGeometry args={[0.16, 10, 8]} />
      </mesh>
    </group>
  );
}

export default function ContactDestination({ narrow, reducedMotion, interactive }: { narrow: boolean; reducedMotion: boolean; interactive: boolean }) {
  const p = CONTACT.monogram;
  const timber = useMemo(timberMaterial, []);
  const stone = useMemo(stoneMaterial, []);
  const metal = useMemo(metalMaterial, []);
  const lampMat = useMemo(() => ledMaterial(2.2), []);
  const glassLamp = useMemo(() => ledMaterial(1.4), []);
  const bandMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#721f2b", roughness: 0.55, metalness: 0.1 }), []);
  const light = useRef<THREE.PointLight>(null);

  // Pier deck planks + piles, built once.
  const pier = useMemo(() => {
    const planks: [number, number][] = [];
    for (let z = 2; z < 30; z += 0.55) planks.push([0, z]);
    const piles: [number, number][] = [];
    for (let z = 3; z < 30; z += 3.4) {
      piles.push([-1.55, z]);
      piles.push([1.55, z]);
    }
    return { planks, piles };
  }, []);

  useFrame(() => {
    const on = THREE.MathUtils.smoothstep(journey.route, DEST - 0.8, DEST);
    if (light.current) light.current.intensity = 14 * on;
  });

  const lamps: [number, number][] = [];
  for (let z = 6; z < 30; z += 6) {
    lamps.push([-1.75, z]);
    lamps.push([1.75, z]);
  }

  return (
    <group>
      <SPMonogram
        position={[p.x, p.y, p.z]}
        scale={narrow ? 1.25 : 1.5}
        assembleFrom={DEST - 0.65}
        reducedMotion={reducedMotion}
        interactive={interactive}
      />

      <group position={[p.x, 0, p.z]}>
        {/* Stone pier head (the sign's foundation) */}
        <mesh material={stone} position={[0, -0.6, 0]}>
          <boxGeometry args={[GATE_HALF * 2 + 4, 2.4, 5]} />
        </mesh>
        <mesh material={stone} position={[0, 0.7, -0.4]}>
          <boxGeometry args={[GATE_HALF * 2 + 3, 0.3, 4]} />
        </mesh>
        {/* Rubble breakwater arms */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={stone} position={[s * (GATE_HALF + 9), -0.9, -2.5]} rotation={[0, s * 0.25, 0]}>
            <boxGeometry args={[16, 2.2, 3.2]} />
          </mesh>
        ))}

        {/* Stone monument plinth carrying the SP harbour mark */}
        <mesh material={stone} position={[0, 0.95, -0.4]}>
          <boxGeometry args={[7.4, 0.5, 3.4]} />
        </mesh>
        <mesh material={stone} position={[0, 1.45, -0.4]}>
          <boxGeometry args={[6.4, 0.5, 2.8]} />
        </mesh>
        <mesh material={bandMat} position={[0, 1.76, -0.4]}>
          <boxGeometry args={[6.5, 0.12, 2.9]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 4.6, 1.05, 1.2]}>
            <mesh material={stone} position={[0, 0.5, 0]}>
              <boxGeometry args={[0.9, 1.0, 0.9]} />
            </mesh>
            <mesh material={metal} position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 2.4, 8]} />
            </mesh>
            <mesh material={glassLamp} position={[0, 3.65, 0]}>
              <cylinderGeometry args={[0.32, 0.24, 0.55, 8]} />
            </mesh>
            <mesh material={metal} position={[0, 4.05, 0]}>
              <coneGeometry args={[0.42, 0.32, 8]} />
            </mesh>
          </group>
        ))}

        {/* Timber pier running toward the boat */}
        <group>
          {pier.planks.map(([x, z], i) => (
            <mesh key={i} material={timber} position={[x, 0.95, z]}>
              <boxGeometry args={[3.4, 0.12, 0.48]} />
            </mesh>
          ))}
          {pier.piles.map(([x, z], i) => (
            <mesh key={i} material={timber} position={[x, -0.4, z]}>
              <cylinderGeometry args={[0.2, 0.22, 3, 8]} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} material={timber} position={[s * 1.6, 1.55, 16]}>
              <boxGeometry args={[0.1, 0.1, 28]} />
            </mesh>
          ))}
          {lamps.map(([x, z], i) => (
            <LampPost key={i} x={x} z={z} lampMat={lampMat} post={metal} />
          ))}
          {/* Mooring bollards at the pier end */}
          {[-1, 1].map((s) => (
            <mesh key={s} material={metal} position={[s * 1.2, 1.25, 29.2]}>
              <cylinderGeometry args={[0.18, 0.24, 0.5, 10]} />
            </mesh>
          ))}
        </group>

        {/* Channel buoys: red to port, green to starboard on the way in */}
        <Buoy x={-7} z={34} color="#a8312f" phase={0} />
        <Buoy x={7} z={34} color="#2f7a4a" phase={1.7} />
        <Buoy x={-9} z={44} color="#a8312f" phase={3.1} />
        <Buoy x={9} z={44} color="#2f7a4a" phase={4.4} />

        <pointLight ref={light} color={new THREE.Color(...LAMP_RGB)} intensity={0} distance={30} decay={1.6} position={[0, 4, 14]} />
      </group>
    </group>
  );
}
