// Procedural construction tools — soft clay/studio look.
// All parts are transformed into shared-material geometries and merged, so each
// tool renders in ~1–3 draw calls. Rounded edges everywhere: they catch the
// studio light and are the difference between "product render" and "default cube".
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { MaterialPresets } from "./materials";

type Detail = 0 | 1 | 2;

/** segment count scaled by device detail level */
const seg = (base: number, d: Detail): number => Math.max(8, Math.round(base * [1, 0.75, 0.5][d]));

interface Placement {
  p?: [number, number, number];
  r?: [number, number, number];
  s?: [number, number, number];
}

/** Collects transformed geometries per material, merges them into few meshes. */
class Parts {
  private byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, mat: THREE.Material, o: Placement = {}): this {
    const [px, py, pz] = o.p ?? [0, 0, 0];
    const [rx, ry, rz] = o.r ?? [0, 0, 0];
    const [sx, sy, sz] = o.s ?? [1, 1, 1];
    // RoundedBoxGeometry is non-indexed while cylinders/torus are indexed —
    // normalize to non-indexed so mergeGeometries accepts every mix.
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(px, py, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(sx, sy, sz),
      ),
    );
    if (g !== geo) geo.dispose();
    const arr = this.byMat.get(mat) ?? [];
    arr.push(g);
    this.byMat.set(mat, arr);
    return this;
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [mat, geos] of this.byMat) {
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      group.add(mesh);
      for (const g of geos) g.dispose(); // merged copies the data
    }
    return group;
  }
}

const rbox = (w: number, h: number, d: number, r: number, detail: Detail) =>
  new RoundedBoxGeometry(w, h, d, Math.max(1, 3 - detail), r);

function buildHammer(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(new THREE.CapsuleGeometry(0.14, 1.7, 6, seg(14, d)), m.terracotta, { p: [0, -0.45, 0] })
    .add(new THREE.TorusGeometry(0.155, 0.05, seg(10, d), seg(18, d)), m.terracottaDeep, { p: [0, -1.2, 0] })
    .add(rbox(0.55, 0.44, 0.44, 0.08, d), m.steel, { p: [0, 0.62, 0] })
    .add(new THREE.CylinderGeometry(0.22, 0.22, 0.28, seg(20, d)), m.steel, { p: [0.38, 0.62, 0], r: [0, 0, Math.PI / 2] })
    .add(rbox(0.46, 0.15, 0.14, 0.05, d), m.steel, { p: [-0.4, 0.78, 0.11], r: [0, 0, 0.55] })
    .add(rbox(0.46, 0.15, 0.14, 0.05, d), m.steel, { p: [-0.4, 0.78, -0.11], r: [0, 0, 0.55] })
    .build();
}

function buildDrill(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(rbox(1.15, 0.62, 0.44, 0.1, d), m.indigo, { p: [0, 0.1, 0] })
    .add(rbox(0.16, 0.5, 0.4, 0.06, d), m.terracotta, { p: [-0.64, 0.1, 0] })
    .add(new THREE.CylinderGeometry(0.17, 0.17, 0.42, seg(18, d)), m.charcoal, { p: [0.72, 0.16, 0], r: [0, 0, Math.PI / 2] })
    .add(new THREE.CylinderGeometry(0.07, 0.13, 0.26, seg(14, d)), m.steel, { p: [1.02, 0.16, 0], r: [0, 0, Math.PI / 2] })
    .add(rbox(0.34, 0.78, 0.38, 0.08, d), m.indigo, { p: [0.28, -0.55, 0], r: [0, 0, 0.1] })
    .add(rbox(0.58, 0.28, 0.42, 0.07, d), m.charcoal, { p: [0.24, -1.02, 0] })
    .add(rbox(0.09, 0.16, 0.12, 0.03, d), m.terracottaDeep, { p: [0.44, -0.32, 0] })
    .build();
}

function buildWrench(m: MaterialPresets, d: Detail): THREE.Group {
  const jawArc = 4.6;
  return new Parts()
    .add(new THREE.TorusGeometry(0.42, 0.15, seg(12, d), seg(28, d), jawArc), m.steel, {
      p: [0, 0.85, 0],
      r: [0, 0, Math.PI / 2 + (Math.PI * 2 - jawArc) / 2], // gap faces up
    })
    .add(rbox(0.28, 1.55, 0.16, 0.07, d), m.steel, { p: [0, -0.15, 0] })
    .add(new THREE.TorusGeometry(0.21, 0.1, seg(10, d), seg(22, d)), m.steel, { p: [0, -1.05, 0] })
    .build();
}

function buildHardHat(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(new THREE.SphereGeometry(0.72, seg(28, d), seg(18, d), 0, Math.PI * 2, 0, Math.PI * 0.52), m.terracotta, { s: [1, 0.85, 1.15] })
    .add(new THREE.CylinderGeometry(0.9, 0.9, 0.07, seg(28, d)), m.terracotta, { p: [0, 0.02, 0], s: [1, 1, 1.18] })
    .add(rbox(0.14, 0.12, 1.05, 0.05, d), m.terracottaDeep, { p: [0, 0.6, 0] })
    .build();
}

function buildSaw(m: MaterialPresets, d: Detail): THREE.Group {
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(2.3, 0.14);
  bladeShape.lineTo(2.3, 0.52);
  bladeShape.lineTo(0, 0.66);
  bladeShape.closePath();

  const handleShape = new THREE.Shape();
  handleShape.moveTo(0, 0);
  handleShape.lineTo(-0.62, 0.08);
  handleShape.lineTo(-0.7, 0.78);
  handleShape.lineTo(-0.1, 0.86);
  handleShape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-0.2, 0.24);
  hole.lineTo(-0.48, 0.28);
  hole.lineTo(-0.52, 0.64);
  hole.lineTo(-0.22, 0.68);
  hole.closePath();
  handleShape.holes.push(hole);

  const bevel = {
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: Math.max(1, 2 - d),
  };
  return new Parts()
    .add(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.05, ...bevel }), m.steel, { p: [-0.6, -0.3, -0.025] })
    .add(new THREE.ExtrudeGeometry(handleShape, { depth: 0.16, ...bevel }), m.terracotta, { p: [-0.55, -0.32, -0.08] })
    .build();
}

function buildScrewdriver(m: MaterialPresets, d: Detail): THREE.Group {
  const profile = [
    new THREE.Vector2(0.001, -0.42),
    new THREE.Vector2(0.14, -0.4),
    new THREE.Vector2(0.2, -0.2),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.19, 0.18),
    new THREE.Vector2(0.12, 0.3),
    new THREE.Vector2(0.06, 0.34),
    new THREE.Vector2(0.001, 0.35),
  ];
  return new Parts()
    .add(new THREE.CylinderGeometry(0.075, 0.075, 1.35, seg(12, d)), m.steel, { p: [0, 0.55, 0] })
    .add(new THREE.CylinderGeometry(0.075, 0.02, 0.18, seg(12, d)), m.steel, { p: [0, 1.3, 0] })
    .add(new THREE.LatheGeometry(profile, seg(24, d)), m.terracotta, { p: [0, -0.45, 0] })
    .add(new THREE.TorusGeometry(0.2, 0.035, seg(8, d), seg(18, d)), m.terracottaDeep, { p: [0, -0.62, 0] })
    .add(new THREE.TorusGeometry(0.17, 0.035, seg(8, d), seg(18, d)), m.terracottaDeep, { p: [0, -0.28, 0] })
    .build();
}

function buildRoller(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(new THREE.CapsuleGeometry(0.11, 0.5, 6, seg(12, d)), m.indigo, { p: [0, -0.85, 0] })
    .add(new THREE.CylinderGeometry(0.035, 0.035, 0.7, seg(10, d)), m.steel, { p: [0, -0.3, 0] })
    .add(new THREE.CylinderGeometry(0.035, 0.035, 1.15, seg(10, d)), m.steel, { p: [0.45, 0.05, 0], r: [0, 0, Math.PI / 2] })
    .add(new THREE.CapsuleGeometry(0.21, 0.85, 8, seg(16, d)), m.terracotta, { p: [1.05, 0.05, 0], r: [0, 0, Math.PI / 2] })
    .build();
}

function buildLevel(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(rbox(2.3, 0.34, 0.17, 0.06, d), m.indigo)
    .add(rbox(0.14, 0.38, 0.19, 0.05, d), m.terracotta, { p: [1.18, 0, 0] })
    .add(rbox(0.14, 0.38, 0.19, 0.05, d), m.terracotta, { p: [-1.18, 0, 0] })
    .add(new THREE.CapsuleGeometry(0.075, 0.3, 6, seg(12, d)), m.cream, { p: [-0.55, 0, 0.1], r: [0, 0, Math.PI / 2] })
    .add(new THREE.CapsuleGeometry(0.075, 0.3, 6, seg(12, d)), m.cream, { p: [0.55, 0, 0.1], r: [0, 0, Math.PI / 2] })
    .build();
}

export const TOOL_BUILDERS: Array<{
  name: string;
  build: (m: MaterialPresets, d: Detail) => THREE.Group;
}> = [
  { name: "hammer", build: buildHammer },
  { name: "drill", build: buildDrill },
  { name: "wrench", build: buildWrench },
  { name: "hardhat", build: buildHardHat },
  { name: "saw", build: buildSaw },
  { name: "screwdriver", build: buildScrewdriver },
  { name: "roller", build: buildRoller },
  { name: "level", build: buildLevel },
];

/** Verified badge: glossy indigo hexagon + cream checkmark + terracotta glow. */
export function buildBadge(
  m: MaterialPresets,
  glowTex: THREE.Texture,
): { group: THREE.Group; checkParts: THREE.Object3D[] } {
  const group = new THREE.Group();

  const hexShape = new THREE.Shape();
  const R = 1.15;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * R;
    const y = Math.sin(a) * R;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
  }
  hexShape.closePath();
  const hex = new THREE.Mesh(
    new THREE.ExtrudeGeometry(hexShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
    m.indigoDeep,
  );
  hex.position.z = -0.13;
  hex.castShadow = true;

  const shortArm = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.55, 0.1, 2, 0.04), m.white);
  shortArm.position.set(-0.3, -0.1, 0.2);
  shortArm.rotation.z = -Math.PI / 4;
  const longArm = new THREE.Mesh(new RoundedBoxGeometry(0.17, 1.05, 0.1, 2, 0.04), m.white);
  longArm.position.set(0.2, 0.05, 0.2);
  longArm.rotation.z = Math.PI / 3.6;

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfea181,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  glow.scale.setScalar(6.5);
  glow.position.z = -0.8;

  group.add(glow, hex, shortArm, longArm);
  return { group, checkParts: [shortArm, longArm] };
}
