import * as THREE from "three";
import { DESTINATIONS, type PanelSide } from "./config";
import { projects } from "../data/content";

const MID = (projects.length - 1) / 2;

// ---------------------------------------------------------------------------
// World layout of every destination and the camera shots that frame them.
// Positions are derived from the mooring points so the whole voyage can be
// re-routed by editing DESTINATIONS only.
// ---------------------------------------------------------------------------

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP_AXIS = new THREE.Vector3(0, 1, 0);
export const STOP = DESTINATIONS.map((d) => V(d.stop[0], 0, d.stop[1]));

// --- About island --------------------------------------------------------------
export const ABOUT = {
  island: STOP[1].clone().add(V(21, 0, -16)),
  get portrait() {
    return this.island.clone().add(V(-7.5, 5.4, 4.5));
  },
};

// --- Skills / Tool island --------------------------------------------------------
export const SKILLS = {
  island: STOP[2].clone().add(V(-21, 0, -15)),
  // one floating cluster per tool group, spread around the island's sea face
  angles: [0.95, 0.32, -0.32, -0.95],
  heights: [4.3, 5.0, 4.6, 5.3],
  radius: 8.5,
  cluster(k: number) {
    const a = this.angles[k];
    return this.island.clone().add(V(Math.cos(a) * this.radius, this.heights[k], Math.sin(a) * this.radius));
  },
};

// --- Project island ------------------------------------------------------------
const PROJ_NORMAL = V(-1, 0, 0.34).normalize();
export const PROJECTS = {
  island: STOP[3].clone().add(V(25, 0, -8)),
  normal: PROJ_NORMAL,
  yaw: Math.atan2(PROJ_NORMAL.x, PROJ_NORMAL.z),
  /** Centre of featured exhibit k: framed prints on rafts moored in a shallow arc off the shore. */
  screen(k: number) {
    const c = k - MID;
    return this.island.clone().add(V(-17.2 - c * c * 0.32, 3.3, 16.5 - k * 6.6));
  },
  /** Each raft turns slightly toward the middle of the arc. */
  exhibitYaw(k: number) {
    return this.yaw - (k - MID) * 0.06;
  },
  more(k: number) {
    return this.island.clone().add(V(-4.5, 8.2, 6.5 - k * 5));
  },
  moreCenter() {
    return this.island.clone().add(V(-4.5, 8.2, -1));
  },
};

// --- Lighthouse --------------------------------------------------------------
export const LIGHTHOUSE = {
  base: STOP[4].clone().add(V(-17, 0, -12)),
  rock: 2.2, // rock top height
  height: 17,
  markers: [4.6, 8.2, 11.8, 15.4],
  get lantern() {
    return this.base.clone().add(V(0, this.rock + this.height + 1.3, 0));
  },
};

// --- Contact horizon ---------------------------------------------------------
export const CONTACT = {
  monogram: STOP[5].clone().add(V(0, 7.2, -36)),
};

// ---------------------------------------------------------------------------
// Camera shots. Each shot looks at a `target` from `target + from`; `frame`
// pushes the subject to one side of the screen, leaving room for the panel.
// ---------------------------------------------------------------------------
export interface Shot {
  target: THREE.Vector3;
  from: THREE.Vector3;
  /** Where the subject sits on screen. */
  frame: PanelSide;
  shift: number;
}

const towards = (from: THREE.Vector3, to: THREE.Vector3, dist: number, up: number) =>
  to.clone().sub(from).setY(0).normalize().multiplyScalar(dist).setY(up);

function buildShots(): Shot[][] {
  const s: Shot[][] = [];
  // 0 — Departure: rear three-quarter of the boat, aurora ahead
  s.push([{ target: STOP[0].clone().setY(0.9), from: V(9.5, 2.1, 2.5), frame: "right", shift: 3.6 }]);
  // 1 — About island
  s.push([
    { target: STOP[1].clone().add(V(9, 3.2, -9)), from: V(-13, 1.8, 20), frame: "right", shift: 3.5 },
    { target: ABOUT.portrait, from: V(-9.5, 0.4, 6.5), frame: "right", shift: 2.6 },
  ]);
  // 2 — Tool island: one shot per tool cluster
  s.push(
    SKILLS.angles.map((_, k) => {
      const c = SKILLS.cluster(k);
      const out = towards(SKILLS.island, c, 1, 0).add(V(0.35, 0, 0.75)).setY(0).normalize();
      return { target: c, from: out.multiplyScalar(11.5).setY(0.9), frame: "left" as PanelSide, shift: 3.3 };
    })
  );
  // 3 — Project island: one shot per screen + a wide shot of the gallery terrace
  s.push([
    // the camera sweeps along the arc: each exhibit is seen from a slightly
    // different angle and height, so scrolling reads as a lateral dolly
    ...projects.map((_, k) => ({
      target: PROJECTS.screen(k).add(V(0, 0.2, 0)),
      from: PROJECTS.normal
        .clone()
        .applyAxisAngle(UP_AXIS, 0.2 - (k / Math.max(1, projects.length - 1)) * 0.4)
        .multiplyScalar(13.6)
        .add(V(0, k % 2 ? 0.9 : 0.35, 0)),
      frame: "right" as PanelSide,
      shift: 5,
    })),
    { target: PROJECTS.moreCenter(), from: PROJECTS.normal.clone().multiplyScalar(22).add(V(0, 8.5, 3)), frame: "right", shift: 7.6 },
  ]);
  // 4 — Lighthouse: start at the light (current role) and descend, one marker at a time
  s.push(
    [...LIGHTHOUSE.markers].reverse().map((h, j) => ({ h, k: LIGHTHOUSE.markers.length - 1 - j })).map(({ h, k }) => ({
      target: LIGHTHOUSE.base.clone().add(V(0, LIGHTHOUSE.rock + h, 0)),
      from: V(1, 0, 0.8).normalize().multiplyScalar(21 + k * 1.2).setY(0.4 + k * 0.6),
      frame: "left" as PanelSide,
      shift: 3.2,
    }))
  );
  // 5 — Horizon: low behind the boat, the monogram rising ahead
  s.push([{ target: CONTACT.monogram, from: V(-2, -3.2, 53), frame: "right", shift: 7 }]);
  return s;
}

export const SHOTS = buildShots();

const UP = V(0, 1, 0);
const f = new THREE.Vector3();
const r = new THREE.Vector3();

/** Resolve a shot into camera position + look target. */
export function shotPose(shot: Shot, narrow: boolean, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  if (narrow) {
    // Content sits in a bottom sheet: centre the subject, frame it higher and wider.
    outPos.copy(shot.target).addScaledVector(shot.from, 1.5);
    outPos.y += 1.4;
    outLook.copy(shot.target);
    // the subject sits in the top third, above the bottom sheet
    outLook.y -= 0.32 * outPos.distanceTo(shot.target);
    return;
  }
  outPos.copy(shot.target).add(shot.from);
  f.copy(shot.target).sub(outPos).normalize();
  r.crossVectors(f, UP).normalize();
  const sign = shot.frame === "right" ? -1 : shot.frame === "left" ? 1 : 0;
  outLook.copy(shot.target).addScaledVector(r, sign * shot.shift);
}
