import { useMemo } from "react";
import * as THREE from "three";
import { sharedUniforms } from "../uniforms";

// Luminous sea motes and fireflies in a box that wraps around the camera in
// the vertex shader: an endless, controlled particle field with no CPU cost.
export default function SeaParticles({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([Math.random() * 80, Math.random(), Math.random() * 80], i * 3);
      seed[i] = Math.random() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: sharedUniforms.uTime, uPR: { value: Math.min(window.devicePixelRatio, 2) } },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime; uniform float uPR;
        varying float vA;
        void main(){
          float t = uTime * 0.2 + aSeed;
          vec3 p = position;
          // wrap XZ in an 80×80 box centred on the camera
          p.xz = mod(p.xz - cameraPosition.xz + 40.0 + vec2(sin(t)*1.5, cos(t*0.8)*1.5), 80.0) - 40.0 + cameraPosition.xz;
          p.y = 0.4 + position.y * 9.0 + sin(t * 1.3 + aSeed) * 0.5;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          float dist = -mv.z;
          vA = smoothstep(40.0, 10.0, dist) * smoothstep(0.8, 4.0, dist) * (0.18 + 0.25 * sin(t * 3.0 + aSeed));
          gl_PointSize = (60.0 / dist) * uPR * (0.5 + fract(aSeed) * 0.9);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.5), smoothstep(0.5, 0.05, d) * max(vA, 0.0));
        }`,
    });
    return { geometry: g, material: m };
  }, [count]);
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
