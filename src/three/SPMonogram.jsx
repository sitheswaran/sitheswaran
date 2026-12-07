import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey } from "../core/store";

// ---------------------------------------------------------------------------
// Custom geometric "SP" monogram, built from first principles.
// Both letters are drawn on a 2 × 3 grid with a 0.45 stroke and 45° chamfers.
// The S has rotational symmetry (chamfers on opposite corners), the P echoes
// its chamfers, so the pair reads as one engineered mark.
// ---------------------------------------------------------------------------
function letterS() {
  const pts = [
    [2, 3], [0.35, 3], [0, 2.65], [0, 1.625], [0.35, 1.275], [1.55, 1.275],
    [1.55, 0.45], [0, 0.45], [0, 0], [1.65, 0], [2, 0.35], [2, 1.375],
    [1.65, 1.725], [0.45, 1.725], [0.45, 2.55], [2, 2.55],
  ];
  return new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
}
function letterP() {
  const outer = [[0, 0], [0.45, 0], [0.45, 1.275], [1.65, 1.275], [2, 1.625], [2, 2.65], [1.65, 3], [0, 3]];
  const s = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = [[0.45, 1.725], [0.45, 2.55], [1.55, 2.55], [1.55, 1.725]];
  s.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
}

const EXTRUDE = { depth: 0.55, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 1, curveSegments: 1 };

function useMonogramParts() {
  return useMemo(() => {
    const s = new THREE.ExtrudeGeometry(letterS(), EXTRUDE);
    const p = new THREE.ExtrudeGeometry(letterP(), EXTRUDE);
    // centre each letter on its own origin
    s.translate(-1, -1.5, -EXTRUDE.depth / 2);
    p.translate(-1, -1.5, -EXTRUDE.depth / 2);
    const sEdges = new THREE.EdgesGeometry(s, 30);
    const pEdges = new THREE.EdgesGeometry(p, 30);

    // Chamfered hexagonal frame (thin ring) around the mark.
    const ring = new THREE.Shape();
    const R = 3.6;
    const r = 3.42;
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const v = [Math.cos(a) * R, Math.sin(a) * R];
      i === 0 ? ring.moveTo(...v) : ring.lineTo(...v);
    }
    const inner = new THREE.Path();
    for (let i = 0; i <= 6; i++) {
      const a = -(i / 6) * Math.PI * 2 + Math.PI / 6;
      const v = [Math.cos(a) * r, Math.sin(a) * r];
      i === 0 ? inner.moveTo(...v) : inner.lineTo(...v);
    }
    ring.holes.push(inner);
    const frame = new THREE.ExtrudeGeometry(ring, { depth: 0.08, bevelEnabled: false });
    frame.translate(0, 0, -0.04);
    return { s, p, sEdges, pEdges, frame };
  }, []);
}

// Soft amber halo behind the mark.
function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,178,104,0.5)");
    grd.addColorStop(0.4, "rgba(190,90,60,0.16)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

/**
 * @param assembleFrom story value at which letters begin flying together
 *        (final contact animation). Omit for the always-assembled hero mark.
 */
export default function SPMonogram({ position, scale = 1, assembleFrom, scrollExit = false, reducedMotion = false, interactive = true }) {
  const parts = useMonogramParts();
  const glow = useGlowTexture();
  const root = useRef();
  const sRef = useRef();
  const pRef = useRef();
  const frameRef = useRef();
  const edgeMat = useRef();
  const look = useRef({ x: 0, y: 0 });

  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#1a1512",
        metalness: 0.9,
        roughness: 0.26,
        clearcoat: 1,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.4,
        emissive: "#0a3a2a",
        emissiveIntensity: 0.25,
      }),
    []
  );
  // Edge light: a bright band of amber light sweeps diagonally across the
  // monogram's edges every few seconds, like a scanner passing over metal.
  const edgeShader = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec3 vP;
          void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uBoost; varying vec3 vP;
          void main(){
            float d = vP.x * 0.55 + vP.y * 0.8;
            float sweep = mod(uTime * 1.6, 9.0) - 4.5;
            float band = exp(-(((d - sweep) * 1.8) * ((d - sweep) * 1.8)));
            vec3 base = vec3(0.95, 0.64, 0.36);
            vec3 hot  = vec3(1.0, 0.92, 0.8);
            float a = 0.55 + band * 0.9 + uBoost * 0.5;
            gl_FragColor = vec4(mix(base, hot, band), clamp(a, 0.0, 1.0));
          }`,
      }),
    []
  );

  const frameMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#6a3a1c", metalness: 1, roughness: 0.3, emissive: "#f2a25c", emissiveIntensity: 0.35 }),
    []
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = root.current;
    if (!g) return;
    const k = 1 - Math.exp(-dt * 3); // damping
    const px = interactive ? journey.pointer.x : 0;
    const py = interactive ? journey.pointer.y : 0;
    look.current.x += (px - look.current.x) * k;
    look.current.y += (py - look.current.y) * k;

    const m = reducedMotion ? 0 : 1;
    // Scroll-linked exit for the hero mark: it spins a half-turn, rises and
    // drifts back as the visitor leaves the first scene.
    const exit = scrollExit ? THREE.MathUtils.smoothstep(journey.story, 0.05, 0.9) : 0;
    g.rotation.y = (Math.sin(t * 0.25) * 0.28 + look.current.x * 0.45) * m + exit * Math.PI * 0.9 * m;
    g.rotation.x = (-look.current.y * 0.25 + Math.sin(t * 0.31) * 0.05) * m - exit * 0.3 * m;
    g.position.y = position[1] + Math.sin(t * 0.6) * 0.25 * m + exit * 4;
    g.position.z = position[2] - exit * 6;

    // Hover reaction: when the pointer is near the centre of the screen the
    // edges flare a little (desktop only).
    const near = interactive ? Math.max(0, 1 - Math.hypot(journey.pointer.x - 0.35, journey.pointer.y - 0.4) * 1.8) : 0;
    edgeShader.uniforms.uTime.value = t;
    edgeShader.uniforms.uBoost.value += (near - edgeShader.uniforms.uBoost.value) * k;

    if (frameRef.current) frameRef.current.rotation.z = t * 0.08 * m;

    // final assemble animation
    if (assembleFrom !== undefined) {
      const a = THREE.MathUtils.smoothstep(journey.story, assembleFrom, assembleFrom + 0.6);
      const e = 1 - Math.pow(1 - a, 3);
      sRef.current.position.set(-1.18 - (1 - e) * 6, (1 - e) * 2, (1 - e) * -3);
      pRef.current.position.set(1.18 + (1 - e) * 6, -(1 - e) * 2, (1 - e) * -3);
      sRef.current.rotation.y = (1 - e) * -1.4;
      pRef.current.rotation.y = (1 - e) * 1.4;
      frameRef.current.scale.setScalar(0.4 + e * 0.6);
      frameMat.opacity = e;
      frameMat.transparent = e < 1;
    }
  });

  return (
    <group ref={root} position={position} scale={scale}>
      <sprite scale={[14, 14, 1]} position={[0, 0, -1.2]}>
        <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <group ref={sRef} position={[-1.18, 0, 0]}>
        <mesh geometry={parts.s} material={body} />
        <lineSegments geometry={parts.sEdges} material={edgeShader} position={[0, 0, 0]} />
      </group>
      <group ref={pRef} position={[1.18, 0, 0]}>
        <mesh geometry={parts.p} material={body} />
        <lineSegments geometry={parts.pEdges} material={edgeShader} />
      </group>
      <mesh ref={frameRef} geometry={parts.frame} material={frameMat} />
      <pointLight color="#f2a25c" intensity={6} distance={14} decay={2} position={[0, 0, 2.5]} />
    </group>
  );
}
