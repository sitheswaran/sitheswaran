import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AURORA_GLSL } from "../shaders";
import { sharedUniforms } from "../uniforms";
import { oceanUniforms } from "./oceanUniforms";
import { WAVES_GLSL } from "./waves";

const vertex = /* glsl */ `
  uniform float uTime;
  ${WAVES_GLSL}
  varying vec3 vWorld;
  varying float vFogDepth;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec2 g;
    w.y += waveH(w.xz, uTime, g);
    vWorld = w.xyz;
    vec4 mv = viewMatrix * w;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  ${AURORA_GLSL}
  ${WAVES_GLSL}
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uQuality;
  uniform vec3 uBoatPos;
  uniform vec2 uBoatDir;
  uniform float uBoatSpeed;
  uniform vec3 uLightPos;
  uniform float uLight;
  uniform float uEdge;
  varying vec3 vWorld;
  varying float vFogDepth;

  // small-scale ripples: analytic slopes of a few short waves crossing at
  // odd angles (cheap: no noise lookups), faded out with distance.
  vec2 ripple(vec2 p){
    float t = uTime;
    vec2 g = vec2(0.0);
    vec2 d1 = vec2(0.8, 0.6), d2 = vec2(-0.47, 0.88), d3 = vec2(0.96, -0.28), d4 = vec2(-0.71, -0.7);
    g += d1 * cos(dot(p, d1) * 1.9 + t * 1.3);
    g += d2 * cos(dot(p, d2) * 2.7 - t * 1.7) * 0.7;
    g += d3 * cos(dot(p, d3) * 3.9 + t * 2.1) * 0.5;
    g += d4 * cos(dot(p, d4) * 5.3 - t * 2.6) * 0.35;
    return g;
  }

  float spec(vec3 N, vec3 V, vec3 L, float p){ return pow(max(dot(N, normalize(L+V)), 0.0), p); }

  void main(){
    vec3 V = normalize(cameraPosition - vWorld);
    vec2 g; waveH(vWorld.xz, uTime, g);
    float detail = (1.0 - smoothstep(25.0, 90.0, vFogDepth)) * uQuality;
    vec2 rp = detail > 0.001 ? ripple(vWorld.xz) * 0.028 * detail : vec2(0.0);
    vec3 N = normalize(vec3(-g.x + rp.x, 1.0, -g.y + rp.y));

    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    vec3 refl = skyColorLite(normalize(R));
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);

    vec3 deepCol = vec3(0.012, 0.045, 0.06);
    vec3 bodyCol = vec3(0.05, 0.16, 0.17);
    // subsurface-ish lift on wave crests facing the viewer
    float crest = smoothstep(-0.2, 0.45, vWorld.y) * 0.5;
    vec3 col = mix(deepCol + bodyCol * crest * 0.5, refl * 1.3, fres);
    // ambient sea tone so reflections of dark sky never read as holes
    col += vec3(0.03, 0.035, 0.05) * (0.6 + 0.4 * crest);

    // the sun's glitter path: a sharp sparkle term + a broad warm sheen
    vec3 S = sunDir();
    float sunSpec = pow(max(dot(R, S), 0.0), 700.0);
    float sunSheen = pow(max(dot(R, S), 0.0), 18.0);
    float sparkle = 0.6 + 0.4 * vnoise(vWorld.xz * 2.2 + uTime * 0.8);
    col += vec3(1.0, 0.72, 0.42) * sunSpec * 9.0 * sparkle * (0.45 + 0.55 * uQuality);
    col += vec3(0.85, 0.42, 0.2) * sunSheen * 0.35;

    // --- boat wake (only evaluated near the boat) ---------------------------
    vec2 d = vWorld.xz - uBoatPos.xz;
    if (dot(d, d) < 3600.0) {
    vec2 f = uBoatDir;
    vec2 r = vec2(-f.y, f.x);
    float along = -dot(d, f);           // > 0 behind the boat
    float side = dot(d, r);
    float behind = smoothstep(-0.5, 2.0, along);
    float fade = exp(-max(along, 0.0) * 0.045);
    float arm = abs(abs(side) - (along * 0.36 + 0.8));
    float arms = exp(-arm * arm * 2.5) * behind * fade * (0.55 + 0.45 * sin(along * 2.4 - uTime * 3.5));
    float centre = exp(-side * side / (0.35 + max(along, 0.0) * 0.05)) * behind * exp(-max(along, 0.0) * 0.07);
    float turb = vnoise(vec2(along * 0.9 - uTime * 1.2, side * 1.8));
    float foam = (arms * 0.75 + centre * smoothstep(0.3, 0.7, turb) * 1.2) * uBoatSpeed;
    // hull contact ring (always a little, more when moving)
    vec2 q = vec2(side / 1.2, dot(d, f) / 2.75);
    float rq = (length(q) - 1.0) * 5.0;
    float ring = exp(-rq * rq) * (0.18 + 0.7 * uBoatSpeed);
    ring *= 0.6 + 0.4 * vnoise(vWorld.xz * 3.0 + uTime);
    foam += ring;
    col += vec3(0.95, 0.85, 0.78) * foam * 0.45;

    // warm deck lamps reflected around the hull
    float near = exp(-dot(d, d) * 0.12);
    col += vec3(1.0, 0.7, 0.4) * spec(N, V, normalize(uBoatPos + vec3(0.0, 1.4, 0.0) - vWorld), 140.0) * near * 0.6;
    }

    // lighthouse lantern: a glittering column of light on the water
    if (uLight > 0.001) {
      vec3 Ld = uLightPos - vWorld;
      float lAtt = uLight / (1.0 + dot(Ld, Ld) * 0.0025);
      col += vec3(1.0, 0.85, 0.6) * spec(N, V, normalize(Ld), 220.0) * lAtt * 2.5;
      col += vec3(0.5, 0.35, 0.2) * exp(-length(Ld.xz) * 0.08) * uLight * 0.2;
    }

    float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    fogF = max(fogF, smoothstep(uEdge * 0.5, uEdge * 0.9, length(vWorld.xz - cameraPosition.xz)));
    col = mix(col, uFogColor, fogF);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function AnimatedWater({ size, segments, quality }: { size: number; segments: number; quality: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, segments, segments);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [size, segments]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          ...sharedUniforms,
          ...oceanUniforms,
          uQuality: { value: quality },
          uEdge: { value: size * 0.5 },
        },
      }),
    [quality, size]
  );
  const cell = size / segments;
  const fwd = useMemo(() => new THREE.Vector3(), []);
  // The water plane follows the camera, snapped to its grid so the vertices
  // never swim; waves are computed in world space so the surface is seamless.
  useFrame(({ camera }) => {
    const m = ref.current;
    if (!m) return;
    camera.getWorldDirection(fwd);
    fwd.setY(0).normalize();
    m.position.x = Math.round((camera.position.x + fwd.x * size * 0.28) / cell) * cell;
    m.position.z = Math.round((camera.position.z + fwd.z * size * 0.28) / cell) * cell;
  });
  return <mesh ref={ref} geometry={geometry} material={material} frustumCulled={false} renderOrder={-1} />;
}
