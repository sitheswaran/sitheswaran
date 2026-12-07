import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  bootLine,
  buildDeck,
  buildHullPart,
  buildTransom,
  halfBeam,
  hullLine,
  mahoganyTexture,
  monogramTexture,
  pennantTexture,
  sheerAt,
  zAt,
} from "./boatGeometry";
import { updateBoat } from "./BoatController";

// ---------------------------------------------------------------------------
// The main character: a classic varnished-mahogany runabout (original design).
// Planked mahogany topsides and deck with pale caulking, cream boot stripe,
// burgundy bottom, chrome rubrails and windscreen, cream leather seats,
// real-world navigation lights (red port, green starboard, white stern),
// a brass SP badge on both bows and an SP pennant on the stern staff.
// ---------------------------------------------------------------------------

function useBoatParts() {
  return useMemo(() => {
    const rail = (side: number) => new THREE.TubeGeometry(hullLine(side, -0.005, 0.0, 0.985, 0.985), 140, 0.028, 8, false);
    const boot = (side: number) => new THREE.TubeGeometry(bootLine(side), 120, 0.022, 6, false);
    return {
      top: buildHullPart("top"),
      bottom: buildHullPart("bottom"),
      transom: buildTransom(),
      deck: buildDeck(),
      rail: [rail(-1), rail(1)],
      boot: [boot(-1), boot(1)],
    };
  }, []);
}

/** Badge transform on the hull side near the bow. */
function badgePose(side: number) {
  const s = 0.68;
  const e = 0.01;
  const slope = (halfBeam(s + e) - halfBeam(s - e)) / (zAt(s + e) - zAt(s - e));
  const yaw = Math.atan(slope);
  return {
    position: [side * (halfBeam(s) * 0.985 + 0.015), sheerAt(s) - 0.22, zAt(s)] as [number, number, number],
    rotation: [0, side * (Math.PI / 2 + yaw), 0] as [number, number, number],
  };
}

export default function MainBoat({ interactive, reducedMotion, lowPower }: { interactive: boolean; reducedMotion: boolean; lowPower: boolean }) {
  const root = useRef<THREE.Group>(null);
  const flag = useRef<THREE.Mesh>(null);
  const parts = useBoatParts();
  const mats = useMemo(() => {
    const sideWood = mahoganyTexture(true, "#d8c7a6");
    const deckWood = mahoganyTexture(false, "#efe4cc");
    const varnish = { clearcoat: 1, clearcoatRoughness: 0.08, roughness: 0.38, metalness: 0, envMapIntensity: 1.1, side: THREE.DoubleSide };
    return {
      top: new THREE.MeshPhysicalMaterial({ map: sideWood, ...varnish }),
      deck: new THREE.MeshPhysicalMaterial({ map: deckWood, ...varnish, side: THREE.FrontSide }),
      bottom: new THREE.MeshPhysicalMaterial({ color: "#5c1a24", roughness: 0.5, clearcoat: 0.4, side: THREE.DoubleSide }),
      boot: new THREE.MeshPhysicalMaterial({ color: "#efe6d2", roughness: 0.3, clearcoat: 0.8 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#e8e4de", metalness: 1, roughness: 0.12, envMapIntensity: 1.6 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: "#9fb8bd",
        metalness: 0.1,
        roughness: 0.03,
        transparent: true,
        opacity: 0.28,
        envMapIntensity: 2.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      leather: new THREE.MeshStandardMaterial({ color: "#e9dcc4", roughness: 0.62, metalness: 0 }),
      leatherPiping: new THREE.MeshStandardMaterial({ color: "#721F2B", roughness: 0.55 }),
      dash: new THREE.MeshPhysicalMaterial({ color: "#3a160c", roughness: 0.3, clearcoat: 1 }),
      badge: new THREE.MeshStandardMaterial({ map: monogramTexture(), metalness: 0.6, roughness: 0.3, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
      flag: new THREE.MeshStandardMaterial({ map: pennantTexture(), transparent: true, side: THREE.DoubleSide, roughness: 0.8 }),
      red: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2a2a").multiplyScalar(1.6), toneMapped: false }),
      green: new THREE.MeshBasicMaterial({ color: new THREE.Color("#22ff6a").multiplyScalar(1.5), toneMapped: false }),
      white: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3dc").multiplyScalar(1.6), toneMapped: false }),
    };
  }, []);

  useFrame((state, dt) => {
    const pose = updateBoat(dt, { interactive, reducedMotion });
    const g = root.current;
    if (!g) return;
    g.position.copy(pose.position);
    g.rotation.set(pose.pitch, pose.heading, pose.roll, "YXZ");
    if (flag.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      flag.current.rotation.y = Math.PI / 2 + Math.sin(t * 3.1) * 0.18 + pose.speed * 0.2;
    }
  });

  const bP = badgePose(-1);
  const bS = badgePose(1);
  // cockpit stations
  const sWind = 0.6; // windscreen
  const sSeat1 = 0.5;
  const sSeat2 = 0.33;
  const deckY = (s: number) => sheerAt(s) + 0.03;
  const navS = 0.78;

  return (
    <group ref={root}>
      <mesh geometry={parts.top} material={mats.top} />
      <mesh geometry={parts.bottom} material={mats.bottom} />
      <mesh geometry={parts.transom} material={mats.top} />
      <mesh geometry={parts.deck} material={mats.deck} />
      {[0, 1].map((i) => (
        <group key={i}>
          <mesh geometry={parts.rail[i]} material={mats.chrome} />
          <mesh geometry={parts.boot[i]} material={mats.boot} />
        </group>
      ))}

      {/* cockpit wells (leather bench seats with burgundy piping) */}
      {[sSeat1, sSeat2].map((s, i) => {
        const w = halfBeam(s) * 1.6;
        return (
          <group key={i} position={[0, deckY(s) - 0.02, zAt(s)]}>
            {[-1, 1].map((side) => (
              <group key={side} position={[side * w * 0.25, 0, 0]}>
                <mesh position={[0, 0.07, 0.12]} material={mats.leather} geometry={new RoundedBoxGeometry(w * 0.48, 0.16, 0.42, 3, 0.05)} />
                <mesh position={[0, 0.29, 0.32]} rotation={[-0.25, 0, 0]} material={mats.leather} geometry={new RoundedBoxGeometry(w * 0.48, 0.38, 0.13, 3, 0.05)} />
              </group>
            ))}
            <mesh position={[0, 0.47, 0.37]} rotation={[-0.25, 0, 0]} material={mats.leatherPiping}>
              <boxGeometry args={[w + 0.01, 0.03, 0.13]} />
            </mesh>
          </group>
        );
      })}

      {/* dashboard, steering wheel */}
      <group position={[0, deckY(sWind), zAt(sWind) + 0.15]}>
        <mesh position={[0, 0.08, 0]} material={mats.dash}>
          <boxGeometry args={[halfBeam(sWind) * 1.7, 0.16, 0.1]} />
        </mesh>
        <mesh position={[-0.32, 0.3, 0.16]} rotation={[-1.15, 0, 0]} material={mats.chrome}>
          <torusGeometry args={[0.16, 0.014, 8, 28]} />
        </mesh>
        <mesh position={[-0.32, 0.2, 0.07]} rotation={[-1.15, 0, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
        </mesh>
      </group>

      {/* raked windscreen with chrome frame */}
      <group position={[0, deckY(sWind) + 0.02, zAt(sWind)]} rotation={[-0.42, 0, 0]}>
        <mesh position={[0, 0.2, 0]} material={mats.glass}>
          <planeGeometry args={[halfBeam(sWind) * 1.8, 0.4]} />
        </mesh>
        <mesh position={[0, 0.405, 0]} material={mats.chrome}>
          <boxGeometry args={[halfBeam(sWind) * 1.82, 0.02, 0.02]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * halfBeam(sWind) * 0.9, 0.2, 0]} material={mats.chrome}>
            <boxGeometry args={[0.02, 0.42, 0.02]} />
          </mesh>
        ))}
      </group>

      {/* engine hatch with chrome vents */}
      <group position={[0, deckY(0.14), zAt(0.14)]}>
        <mesh material={mats.deck} position={[0, 0.05, 0]}>
          <boxGeometry args={[halfBeam(0.14) * 1.2, 0.1, 0.7]} />
        </mesh>
        {[-0.2, 0, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.105, 0]} material={mats.chrome}>
            <boxGeometry args={[0.04, 0.012, 0.45]} />
          </mesh>
        ))}
      </group>

      {/* bow cleat + navigation light */}
      <mesh position={[0, deckY(0.9) + 0.02, zAt(0.9)]} material={mats.chrome}>
        <boxGeometry args={[0.04, 0.04, 0.22]} />
      </mesh>
      <mesh position={[-halfBeam(navS) - 0.02, sheerAt(navS) + 0.03, zAt(navS)]} material={mats.red}>
        <boxGeometry args={[0.035, 0.05, 0.12]} />
      </mesh>
      <mesh position={[halfBeam(navS) + 0.02, sheerAt(navS) + 0.03, zAt(navS)]} material={mats.green}>
        <boxGeometry args={[0.035, 0.05, 0.12]} />
      </mesh>

      {/* stern staff: white stern light + SP pennant */}
      <group position={[0, deckY(0.02), zAt(0.02)]}>
        <mesh position={[0, 0.35, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.012, 0.016, 0.7, 6]} />
        </mesh>
        <mesh position={[0, 0.72, 0]} material={mats.white}>
          <sphereGeometry args={[0.035, 10, 8]} />
        </mesh>
        <mesh ref={flag} position={[0, 0.56, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.flag}>
          <planeGeometry args={[0.36, 0.22]} />
        </mesh>
      </group>

      {/* brass SP badge on both bows */}
      <mesh position={bP.position} rotation={bP.rotation} material={mats.badge}>
        <planeGeometry args={[0.32, 0.32]} />
      </mesh>
      <mesh position={bS.position} rotation={bS.rotation} material={mats.badge}>
        <planeGeometry args={[0.32, 0.32]} />
      </mesh>

      {/* warm cockpit lamp */}
      <pointLight color="#ffc68a" intensity={lowPower ? 1.2 : 2.5} distance={5} decay={2} position={[0, 1.2, zAt(0.42)]} />
    </group>
  );
}
