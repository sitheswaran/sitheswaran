import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sharedUniforms } from "./uniforms";

// Stars: points on the upper hemisphere of a camera-following shell.
export function Stars({ count }) {
  const ref = useRef();
  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const tw = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = Math.random() * Math.PI * 2;
      const v = 0.04 + Math.pow(Math.random(), 0.8) * 0.96; // mostly above horizon
      const r = 380;
      const y = v;
      const rr = Math.sqrt(1 - y * y);
      pos.set([Math.cos(u) * rr * r, y * r, Math.sin(u) * rr * r], i * 3);
      size[i] = Math.random() < 0.06 ? 2.6 : 0.9 + Math.random() * 1.1;
      tw[i] = Math.random() * 6.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aTw", new THREE.BufferAttribute(tw, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: sharedUniforms.uTime, uPR: { value: Math.min(window.devicePixelRatio, 2) } },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute float aTw;
        uniform float uTime; uniform float uPR;
        varying float vA;
        void main(){
          vA = 0.55 + 0.45*sin(uTime*1.3 + aTw);
          // only the high sky shows first stars at sunset
          vA *= smoothstep(160.0, 340.0, position.y) * 0.55;
          gl_PointSize = aSize * uPR;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA;
          gl_FragColor = vec4(vec3(0.95, 0.92, 0.88), a);
        }`,
    });
    return { geometry: g, material: m };
  }, [count]);
  useFrame(({ camera }) => ref.current && ref.current.position.copy(camera.position));
  return <points ref={ref} geometry={geometry} material={material} renderOrder={-5} frustumCulled={false} />;
}
