import * as THREE from "three";
import { DESTINATIONS, LAST } from "./config";

// The sailing line: a smooth curve through every mooring point, with one
// extra control point before the start and after the end for clean tangents.
const stops = DESTINATIONS.map((d) => new THREE.Vector3(d.stop[0], 0, d.stop[1]));
const pts = [
  stops[0].clone().add(new THREE.Vector3(0, 0, 40)),
  ...stops,
  stops[LAST].clone().add(new THREE.Vector3(0, 0, -40)),
];
export const ROUTE = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
const SEGS = pts.length - 1;

/** Curve parameter for a route value in destination units (0 → LAST). */
export const routeT = (route: number) => (THREE.MathUtils.clamp(route, -0.5, LAST + 0.5) + 1) / SEGS;

export function routePoint(route: number, out = new THREE.Vector3()) {
  return ROUTE.getPoint(routeT(route), out);
}
export function routeTangent(route: number, out = new THREE.Vector3()) {
  return ROUTE.getTangent(routeT(route), out).setY(0).normalize();
}
export const stopPoint = (i: number) => stops[i].clone();
