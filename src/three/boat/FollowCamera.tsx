import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../../core/store";
import { DESTINATIONS } from "../../journey/config";
import { SHOTS, shotPose } from "../../journey/layout";
import { boatPose } from "./BoatController";

// ---------------------------------------------------------------------------
// Camera director. While sailing it rides behind the boat (follow cam); as
// the boat slows into a mooring it eases into that destination's composed
// shot, and while moored it moves between the per-step shots. Everything is
// a pure function of the journey state, so reversing the scroll reverses
// the camera exactly.
// ---------------------------------------------------------------------------

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const pA = new THREE.Vector3();
const lA = new THREE.Vector3();
const pB = new THREE.Vector3();
const lB = new THREE.Vector3();
const followPos = new THREE.Vector3();
const followLook = new THREE.Vector3();
const goalPos = new THREE.Vector3();
const goalLook = new THREE.Vector3();
const camRight = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function destinationShot(i: number, step: number, narrow: boolean, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const shots = SHOTS[i];
  const k0 = Math.max(0, Math.min(shots.length - 1, Math.floor(step)));
  const k1 = Math.min(shots.length - 1, k0 + 1);
  const t = step - k0;
  shotPose(shots[k0], narrow, outPos, outLook);
  if (k1 !== k0 && t > 0) {
    shotPose(shots[k1], narrow, pB, lB);
    outPos.lerp(pB, t);
    outLook.lerp(lB, t);
  }
}

export default function FollowCamera({ narrow, reducedMotion, interactive }: { narrow: boolean; reducedMotion: boolean; interactive: boolean }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());
  const init = useRef(false);
  const start = useRef<number | null>(null);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const route = journey.route;
    const nearest = Math.round(route);
    const away = Math.abs(route - nearest);

    // 1. destination shot for the nearest mooring
    let step: number;
    if (nearest === journey.dest && journey.u > 0 && Math.abs(route - journey.dest) < 1e-6) step = journey.camStep;
    else step = route > nearest ? DESTINATIONS[nearest].steps - 1 : 0;
    destinationShot(nearest, step, narrow, pA, lA);

    // 2. follow cam behind the boat (ignores bobbing so the frame stays calm)
    const b = boatPose.position;
    const fw = boatPose.forward;
    const rt = boatPose.right;
    followPos.set(b.x, 0, b.z).addScaledVector(fw, narrow ? -14 : -11.5).addScaledVector(rt, 2.4).setY(narrow ? 5.2 : 4.2);
    followLook.set(b.x, 1.2, b.z).addScaledVector(fw, 16);

    // 3. blend: full shot when moored, full follow mid-voyage
    const w = 1 - smooth(0.0, 0.42, away);
    goalPos.copy(followPos).lerp(pA, w);
    goalLook.copy(followLook).lerp(lA, w);

    // 4. pointer parallax (desktop)
    if (interactive && !reducedMotion) {
      camRight.copy(goalLook).sub(goalPos).normalize().cross(UP).normalize();
      goalPos.addScaledVector(camRight, journey.pointer.x * 0.55);
      goalPos.y += journey.pointer.y * 0.3;
    }

    // 5. opening crane: descend from above onto the boat on first load
    if (start.current === null) start.current = state.clock.elapsedTime;
    const intro = reducedMotion ? 1 : smooth(0, 1, (state.clock.elapsedTime - start.current) / 3.2);
    if (intro < 1 && route < 0.5) {
      const e = 1 - intro;
      goalPos.y += e * 9;
      goalPos.z += e * 14;
      goalLook.y += e * 5;
    }

    if (!init.current) {
      camera.position.copy(goalPos);
      look.current.copy(goalLook);
      init.current = true;
    }
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    camera.position.lerp(goalPos, k);
    look.current.lerp(goalLook, k);
    camera.lookAt(look.current);

    // subtle FOV breathing with speed
    const pc = camera as THREE.PerspectiveCamera;
    const fov = (narrow ? 60 : 46) + boatPose.speed * 5 * (1 - w);
    if (Math.abs(pc.fov - fov) > 0.01) {
      pc.fov += (fov - pc.fov) * k;
      pc.updateProjectionMatrix();
    }
  });
  return null;
}
