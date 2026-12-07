import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { skyVertex, skyFragment } from "./shaders";
import { sharedUniforms } from "./uniforms";

// Sky dome that follows the camera so the horizon is always infinitely far.
export default function AuroraSky() {
  const ref = useRef();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { uTime: sharedUniforms.uTime, uAurora: sharedUniforms.uAurora, uTint: sharedUniforms.uTint },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    []
  );
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.copy(camera.position);
  });
  return (
    <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[420, 48, 24]} />
    </mesh>
  );
}
