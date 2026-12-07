import * as THREE from "three";
import { journey } from "../../core/store";
import { routePoint, routeTangent } from "../../journey/route";
import { sharedUniforms } from "../uniforms";
import { oceanUniforms } from "../ocean/oceanUniforms";
import { waveHeight } from "../ocean/waves";
import { LENGTH } from "./boatGeometry";

// ---------------------------------------------------------------------------
// Boat physics-lite: follows the route (never teleports), floats on the same
// wave function the water draws, leans into turns, lifts its bow with speed
// and responds softly to the pointer. Writes its pose for the camera and the
// wake uniforms for the water.
// ---------------------------------------------------------------------------

export const boatPose = {
  position: new THREE.Vector3(),
  forward: new THREE.Vector3(0, 0, -1),
  right: new THREE.Vector3(1, 0, 0),
  heading: 0,
  speed: 0, // 0 → 1
  pitch: 0,
  roll: 0,
};

const base = new THREE.Vector3();
const tan = new THREE.Vector3();
let lastRoute = 0;
let lastHeading = 0;
let drift = 0;
let yawOff = 0;
let turnRoll = 0;
let smoothHeading = 0;
let initialised = false;

const ROUTE_UNIT_LENGTH = 85; // ≈ world distance between two moorings
const damp = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function updateBoat(dt: number, opts: { interactive: boolean; reducedMotion: boolean }) {
  dt = Math.min(dt, 0.05);
  const route = journey.route;
  routePoint(route, base);
  routeTangent(route, tan);
  const heading = Math.atan2(-tan.x, -tan.z);
  if (!initialised) {
    lastRoute = route;
    smoothHeading = heading;
    lastHeading = heading;
    initialised = true;
  }

  // speed from route progress
  const v = dt > 0 ? (Math.abs(route - lastRoute) * ROUTE_UNIT_LENGTH) / Math.max(dt, 1 / 30) : 0;
  lastRoute = route;
  boatPose.speed += (Math.min(1, v / 28) - boatPose.speed) * damp(dt, 2.5);

  // turning: lean into the curve
  const turnRate = dt > 0 ? wrap(heading - lastHeading) / dt : 0;
  lastHeading = heading;
  turnRoll += (THREE.MathUtils.clamp(turnRate * 0.5, -0.22, 0.22) - turnRoll) * damp(dt, 3);

  // pointer: the boat drifts and yaws a little towards the cursor
  const px = opts.interactive && !opts.reducedMotion ? journey.pointer.x : 0;
  drift += (px * 1.3 - drift) * damp(dt, 1.4);
  yawOff += (-px * 0.22 - yawOff) * damp(dt, 1.8);

  // heading eases towards the route tangent so scroll steps never twitch the hull
  smoothHeading += wrap(heading - smoothHeading) * damp(dt, opts.reducedMotion ? 30 : 6);
  boatPose.heading = smoothHeading + yawOff;
  boatPose.forward.set(-Math.sin(boatPose.heading), 0, -Math.cos(boatPose.heading));
  boatPose.right.set(-boatPose.forward.z, 0, boatPose.forward.x);
  boatPose.position.copy(base).addScaledVector(boatPose.right, drift);

  // buoyancy from four hull probes
  const t = sharedUniforms.uTime.value;
  const ws = oceanUniforms.uWaveScale.value;
  const p = boatPose.position;
  const h = (dx: number, dz: number) => waveHeight(p.x + dx, p.z + dz, t, ws);
  const half = LENGTH * 0.42;
  const f = boatPose.forward;
  const r = boatPose.right;
  const hBow = h(f.x * half, f.z * half);
  const hStern = h(-f.x * half, -f.z * half);
  const hPort = h(-r.x * 0.9, -r.z * 0.9);
  const hStb = h(r.x * 0.9, r.z * 0.9);
  const heave = (hBow + hStern + hPort + hStb) / 4;
  const pitch = Math.atan2(hBow - hStern, half * 2) * 0.85 + boatPose.speed * 0.06;
  const roll = Math.atan2(hStb - hPort, 1.8) * 0.85 + turnRoll - drift * 0.03;
  boatPose.pitch += (pitch - boatPose.pitch) * damp(dt, 6);
  boatPose.roll += (roll - boatPose.roll) * damp(dt, 5);
  p.y = heave * 0.85 - boatPose.speed * 0.06 + 0.02;

  // wake + lights for the water shader
  oceanUniforms.uBoatPos.value.copy(p);
  oceanUniforms.uBoatDir.value.set(f.x, f.z);
  oceanUniforms.uBoatSpeed.value = boatPose.speed;
  return boatPose;
}
