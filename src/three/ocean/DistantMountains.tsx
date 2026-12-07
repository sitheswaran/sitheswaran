import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fbm, ridged } from "../world";
import { sharedUniforms } from "../uniforms";

// ---------------------------------------------------------------------------
// Distant mountain ranges: two rings of faceted peaks that travel with the
// camera (like the sky), so the horizon always reads as far away. Shaded as
// misty silhouettes against the aurora, with a faint amber rim on top.
// ---------------------------------------------------------------------------

function buildRing(radius: number, height: number, seed: number, segs: number) {
  const pos: number[] = [];
  const hAttr: number[] = [];
  const top: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const u = Math.cos(a) * 2.2 + seed;
    const v = Math.sin(a) * 2.2 + seed * 1.7;
    let h = Math.pow(ridged(u, v, 4), 1.5) * height + fbm(u * 3, v * 3, 2) * height * 0.15;
    // keep the journey direction (−Z) a little lower so the aurora breathes
    h *= 0.55 + 0.45 * (1 - Math.max(0, -Math.sin(a)) * 0.5);
    top.push(new THREE.Vector3(Math.cos(a) * radius, h, Math.sin(a) * radius));
  }
  for (let i = 0; i < segs; i++) {
    const a = top[i];
    const b = top[i + 1];
    const a0 = a.clone().setY(-8);
    const b0 = b.clone().setY(-8);
    pos.push(a0.x, a0.y, a0.z, b0.x, b0.y, b0.z, b.x, b.y, b.z);
    pos.push(a0.x, a0.y, a0.z, b.x, b.y, b.z, a.x, a.y, a.z);
    hAttr.push(0, 0, 1, 0, 1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aH", new THREE.Float32BufferAttribute(hAttr, 1));
  return g;
}

const material = (shade: number) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    uniforms: { uAurora: sharedUniforms.uAurora, uFogColor: sharedUniforms.uFogColor, uShade: { value: shade } },
    vertexShader: /* glsl */ `
      attribute float aH; varying float vH; varying float vY;
      void main(){ vH = aH; vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: /* glsl */ `
      uniform float uAurora; uniform vec3 uFogColor; uniform float uShade;
      varying float vH; varying float vY;
      void main(){
        // layered evening silhouettes: farther ranges are paler (aerial perspective)
        vec3 rock = mix(uFogColor * 0.9, vec3(0.07, 0.06, 0.09), uShade - 0.6);
        vec3 col = mix(uFogColor, rock, smoothstep(0.0, 0.7, vH));
        col += vec3(0.55, 0.28, 0.14) * smoothstep(0.88, 1.0, vH) * 0.18 * uAurora; // sunlit ridge
        // sea mist at the base
        col = mix(col, uFogColor, smoothstep(8.0, -6.0, vY));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });

export default function DistantMountains({ segs }: { segs: number }) {
  const ref = useRef<THREE.Group>(null);
  const rings = useMemo(
    () => [
      { geo: buildRing(395, 48, 4.7, segs), mat: material(0.9) },
      { geo: buildRing(340, 28, 1.3, segs), mat: material(1.5) },
    ],
    [segs]
  );
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.set(camera.position.x, 0, camera.position.z);
  });
  return (
    <group ref={ref}>
      {rings.map((r, i) => (
        <mesh key={i} geometry={r.geo} material={r.mat} renderOrder={-8 + i} frustumCulled={false} />
      ))}
    </group>
  );
}
