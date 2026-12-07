import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { journey, onHoverTool, setHoverTool } from "../../core/store";
import { skillGroups } from "../../data/content";
import { glyphDataUri, initials } from "../../data/glyphs";
import { SHOTS, SKILLS, shotPose } from "../../journey/layout";
import { Island, LAMP_RGB, islandHeight, metalMaterial, stoneMaterial, timberMaterial, useApproach, type IslandOpts } from "./islandKit";

// ---------------------------------------------------------------------------
// Tool Island: a wooded island with a stone terrace and timber pavilion on
// top, and four signboards around its sea face (one per tool group). Each
// board carries the authentic logos as mounted tiles; tiles react to hover
// and highlight in sync with the HTML list.
// ---------------------------------------------------------------------------

const OPTS: IslandOpts = {
  radius: 12,
  height: 3.2,
  seed: 7.7,
  plateau: 0.55,
  trees: 22,
  boulders: 14,
  clear: [{ x: 0, z: 0, r: 5.2 }, ...SKILLS.angles.map((a) => ({ x: Math.cos(a) * SKILLS.radius, z: Math.sin(a) * SKILLS.radius, r: 3.4 }))],
};
const getRoute = () => journey.route;
const TILE = 1.25;

type Tool = { name: string; icon?: string; glyph?: string; detail?: string; mono?: boolean };

/** Draw a tile face: dark glass, amber rim, the logo (or initials if the logo can't load). */
function makeTileTexture(tool: Tool): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const base = () => {
    g.clearRect(0, 0, 256, 256);
    const grd = g.createLinearGradient(0, 0, 256, 256);
    grd.addColorStop(0, "#2a2522");
    grd.addColorStop(1, "#151311");
    g.fillStyle = grd;
    g.beginPath();
    g.roundRect(6, 6, 244, 244, 42);
    g.fill();
    g.strokeStyle = "rgba(242, 162, 92,0.55)";
    g.lineWidth = 3;
    g.stroke();
  };
  const fallback = () => {
    base();
    g.fillStyle = "#F2F0E9";
    g.font = "600 84px Manrope, Inter, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(initials(tool.name), 128, 134);
    tex.needsUpdate = true;
  };
  base();
  const src = tool.glyph ? glyphDataUri(tool.glyph) : tool.icon;
  // No logo source: show an initials tile (never a made-up logo).
  if (!src) {
    fallback();
    return tex;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.referrerPolicy = "no-referrer";
  img.onload = () => {
    try {
      base();
      const s = 128;
      const r = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
      const w = r >= 1 ? s : s * r;
      const h = r >= 1 ? s / r : s;
      if (tool.mono) {
        // monochrome marks: recolour to the light text colour
        const o = document.createElement("canvas");
        o.width = o.height = 256;
        const og = o.getContext("2d")!;
        og.drawImage(img, 128 - w / 2, 128 - h / 2, w, h);
        og.globalCompositeOperation = "source-in";
        og.fillStyle = "#F2F0E9";
        og.fillRect(0, 0, 256, 256);
        g.drawImage(o, 0, 0);
      } else if ((tool as any).appIcon) {
        // square app icons keep their own background: clip to a rounded square
        g.save();
        g.beginPath();
        g.roundRect(128 - w / 2, 128 - h / 2, w, h, 28);
        g.clip();
        g.drawImage(img, 128 - w / 2, 128 - h / 2, w, h);
        g.restore();
      } else g.drawImage(img, 128 - w / 2, 128 - h / 2, w, h);
      g.getImageData(0, 0, 1, 1); // throws if the canvas got tainted
      tex.needsUpdate = true;
    } catch {
      fallback();
    }
  };
  img.onerror = fallback;
  img.src = src;
  return tex;
}

function roundedPlate() {
  const s = new THREE.Shape();
  const w = TILE / 2;
  const r = 0.22;
  s.moveTo(-w + r, -w);
  s.lineTo(w - r, -w);
  s.quadraticCurveTo(w, -w, w, -w + r);
  s.lineTo(w, w - r);
  s.quadraticCurveTo(w, w, w - r, w);
  s.lineTo(-w + r, w);
  s.quadraticCurveTo(-w, w, -w, w - r);
  s.lineTo(-w, -w + r);
  s.quadraticCurveTo(-w, -w, -w + r, -w);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -0.16);
  return g;
}

function ToolTile({ tool, position, group, plate, enabled }: { tool: Tool; position: [number, number, number]; group: number; plate: THREE.BufferGeometry; enabled: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const tex = useMemo(() => (enabled ? makeTileTexture(tool) : null), [tool, enabled]);
  const plateMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#1d1b19", metalness: 0.5, roughness: 0.35, clearcoat: 0.6, envMapIntensity: 1.2, emissive: "#ffb56b", emissiveIntensity: 0 }),
    []
  );
  const faceMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }), []);
  useEffect(() => {
    faceMat.map = tex;
    faceMat.needsUpdate = true;
  }, [tex, faceMat]);
  // reflect hover coming from the HTML list
  useEffect(() => onHoverTool((n) => setHover(n === tool.name)), [tool.name]);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const active = journey.dest === 2 && journey.shown && journey.step === group;
    const k = 1 - Math.exp(-dt * 8);
    // mounted on the board: hover pops the tile forward instead of floating it
    g.position.z = THREE.MathUtils.lerp(g.position.z, position[2] + (hover ? 0.22 : 0), k);
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, hover ? 1.08 : 1, k));
    plateMat.emissiveIntensity = THREE.MathUtils.lerp(plateMat.emissiveIntensity, hover ? 0.45 : active ? 0.08 : 0, k);
    faceMat.opacity = THREE.MathUtils.lerp(faceMat.opacity, active || hover ? 1 : 0.7, k);
  });

  const over = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    e.stopPropagation();
    setHoverTool(tool.name);
    document.body.classList.add("is-hovering-3d");
  };
  const out = () => {
    if (journey.hoverTool === tool.name) setHoverTool(null);
    document.body.classList.remove("is-hovering-3d");
  };
  return (
    <group ref={ref} position={position}>
      <mesh geometry={plate} material={plateMat} onPointerOver={over} onPointerOut={out} onClick={over} />
      <mesh position={[0, 0, 0.03]} material={faceMat}>
        <planeGeometry args={[TILE * 0.92, TILE * 0.92]} />
      </mesh>
    </group>
  );
}

interface BoardMats {
  board: THREE.Material;
  timber: THREE.Material;
  iron: THREE.Material;
  bulb: THREE.Material;
}

/** One signboard per tool group: timber frame on two posts, charcoal board, a lamp above. */
function Cluster({ k, plate, enabled, narrow, mats }: { k: number; plate: THREE.BufferGeometry; enabled: boolean; narrow: boolean; mats: BoardMats }) {
  const group = skillGroups[k];
  const ref = useRef<THREE.Group>(null);
  const centre = useMemo(() => SKILLS.cluster(k).sub(SKILLS.island), [k]);
  // face the camera shot that frames this cluster (yaw only: boards stand upright)
  useEffect(() => {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    shotPose(SHOTS[2][k], narrow, pos, look);
    ref.current?.lookAt(pos.setY(SKILLS.cluster(k).y));
  }, [k, narrow]);
  const cols = 3;
  const n = group.tools.length;
  const rows = Math.ceil(n / cols);
  const bw = cols * 1.6 + 0.5;
  const bh = rows * 1.6 + 0.5;
  const ground = useMemo(() => islandHeight(OPTS, centre.x, centre.z) - 0.3, [centre]);
  const postH = Math.max(1, centre.y - ground);
  return (
    <group ref={ref} position={centre}>
      {/* board + frame */}
      <mesh position={[0, 0, -0.2]} material={mats.board}>
        <boxGeometry args={[bw, bh, 0.12]} />
      </mesh>
      {(
        [
          [0, bh / 2 + 0.08, bw + 0.36, 0.16],
          [0, -bh / 2 - 0.08, bw + 0.36, 0.16],
          [-bw / 2 - 0.08, 0, 0.16, bh],
          [bw / 2 + 0.08, 0, 0.16, bh],
        ] as const
      ).map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, -0.16]} material={mats.timber}>
          <boxGeometry args={[w, h, 0.22]} />
        </mesh>
      ))}
      {/* posts from the board down into the ground */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (bw / 2 - 0.4), -postH / 2, -0.36]} material={mats.timber}>
          <boxGeometry args={[0.24, postH + bh * 0.5, 0.24]} />
        </mesh>
      ))}
      {/* lamp on a bracket over the board */}
      <mesh position={[0, bh / 2 + 0.24, -0.06]} material={mats.iron}>
        <boxGeometry args={[0.06, 0.3, 0.06]} />
      </mesh>
      <mesh position={[0, bh / 2 + 0.37, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={mats.iron}>
        <cylinderGeometry args={[0.03, 0.03, 0.42, 6]} />
      </mesh>
      <mesh position={[0, bh / 2 + 0.35, 0.15]} material={mats.iron}>
        <boxGeometry args={[0.9, 0.06, 0.5]} />
      </mesh>
      <mesh position={[0, bh / 2 + 0.3, 0.38]} material={mats.bulb}>
        <boxGeometry args={[0.7, 0.03, 0.05]} />
      </mesh>
      {group.tools.map((tool, i) => {
        const r = Math.floor(i / cols);
        const inRow = r === rows - 1 ? n - r * cols : cols;
        const c = i % cols;
        const x = (c - (inRow - 1) / 2) * 1.6;
        const y = ((rows - 1) / 2 - r) * 1.6;
        return <ToolTile key={tool.name} tool={tool} group={k} plate={plate} enabled={enabled} position={[x, y, 0]} />;
      })}
    </group>
  );
}

/** Open timber pavilion (six posts, hipped roof) on a round stone terrace. */
function Pavilion({ y, mats }: { y: number; mats: { stone: THREE.Material; timber: THREE.Material; roof: THREE.Material; bulb: THREE.Material } }) {
  const posts = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2 + Math.PI / 6), []);
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.2, 0]} material={mats.stone}>
        <cylinderGeometry args={[4.4, 4.7, 0.9, 40]} />
      </mesh>
      <mesh position={[0, 0.75, 0]} material={mats.stone}>
        <cylinderGeometry args={[3.4, 3.5, 0.3, 40]} />
      </mesh>
      {posts.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 2.6, 2.05, Math.sin(a) * 2.6]} material={mats.timber}>
          <cylinderGeometry args={[0.12, 0.14, 2.6, 8]} />
        </mesh>
      ))}
      <mesh position={[0, 3.45, 0]} material={mats.timber}>
        <cylinderGeometry args={[2.85, 2.85, 0.22, 6]} />
      </mesh>
      <mesh position={[0, 4.3, 0]} material={mats.roof}>
        <coneGeometry args={[3.5, 1.6, 6]} />
      </mesh>
      <mesh position={[0, 3.1, 0]} material={mats.bulb}>
        <sphereGeometry args={[0.16, 12, 8]} />
      </mesh>
    </group>
  );
}

export default function SkillsIsland({ narrow }: { narrow: boolean; reducedMotion: boolean }) {
  const near = useApproach(2, 1.4, getRoute);
  const plate = useMemo(roundedPlate, []);
  const mats = useMemo(
    () => ({
      board: new THREE.MeshStandardMaterial({ color: "#232120", roughness: 0.8, metalness: 0.1 }),
      timber: timberMaterial(),
      iron: metalMaterial(),
      stone: stoneMaterial(),
      roof: new THREE.MeshStandardMaterial({ color: "#5b3a2a", roughness: 0.85 }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(...LAMP_RGB).multiplyScalar(1.5), toneMapped: false }),
    }),
    []
  );
  const top = useMemo(() => islandHeight(OPTS, 0, 0), []);
  return (
    <group position={SKILLS.island}>
      <Island position={new THREE.Vector3()} opts={OPTS} />
      <Pavilion y={top - 0.25} mats={mats} />
      {skillGroups.map((_, k) => (
        <Cluster key={k} k={k} plate={plate} enabled={near} narrow={narrow} mats={mats} />
      ))}
      <pointLight color="#ffc68a" intensity={12} distance={20} decay={2} position={[0, top + 3, 0]} />
    </group>
  );
}
