// Procedural workshop objects — the "soft lacquer" product look.
// Every part is a rounded primitive merged per material, so each tool is
// 1–3 draw calls. Chunky proportions and rounded edges are deliberate:
// they are what catch the studio light and read as a designed product
// rather than a default cube.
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
  new RoundedBoxGeometry(w, h, d, Math.max(2, 4 - detail), r);

function buildHammer(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    // satin terracotta grip with a soft flare at the base
    .add(new THREE.CapsuleGeometry(0.17, 1.6, 8, seg(16, d)), m.terracotta, { p: [0, -0.42, 0] })
    .add(new THREE.TorusGeometry(0.185, 0.055, seg(10, d), seg(20, d)), m.terracottaDeep, { p: [0, -1.18, 0], r: [Math.PI / 2, 0, 0] })
    // polished steel head: chunky cheek + striking face
    .add(rbox(0.62, 0.5, 0.5, 0.1, d), m.steel, { p: [0, 0.66, 0] })
    .add(new THREE.CylinderGeometry(0.24, 0.26, 0.3, seg(22, d)), m.steel, { p: [0.44, 0.66, 0], r: [0, 0, Math.PI / 2] })
    // claw, split into two curved fingers
    .add(rbox(0.52, 0.17, 0.15, 0.055, d), m.steel, { p: [-0.46, 0.8, 0.12], r: [0, 0, 0.62] })
    .add(rbox(0.52, 0.17, 0.15, 0.055, d), m.steel, { p: [-0.46, 0.8, -0.12], r: [0, 0, 0.62] })
    // cream collar where head meets handle
    .add(new THREE.CylinderGeometry(0.15, 0.13, 0.14, seg(18, d)), m.cream, { p: [0, 0.3, 0] })
    .build();
}

function buildDrill(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(rbox(1.2, 0.66, 0.48, 0.11, d), m.indigo, { p: [0, 0.12, 0] })
    // terracotta accent cap on the back
    .add(rbox(0.18, 0.52, 0.42, 0.07, d), m.terracotta, { p: [-0.66, 0.12, 0] })
    // charcoal gearbox + steel chuck
    .add(new THREE.CylinderGeometry(0.18, 0.18, 0.44, seg(18, d)), m.charcoal, { p: [0.74, 0.18, 0], r: [0, 0, Math.PI / 2] })
    .add(new THREE.CylinderGeometry(0.08, 0.14, 0.28, seg(14, d)), m.steel, { p: [1.05, 0.18, 0], r: [0, 0, Math.PI / 2] })
    // handle with battery foot
    .add(rbox(0.36, 0.82, 0.4, 0.09, d), m.indigo, { p: [0.26, -0.56, 0], r: [0, 0, 0.1] })
    .add(rbox(0.6, 0.3, 0.44, 0.08, d), m.charcoal, { p: [0.22, -1.05, 0] })
    // cream trigger
    .add(rbox(0.1, 0.18, 0.13, 0.035, d), m.cream, { p: [0.42, -0.3, 0] })
    .build();
}

function buildLevel(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(rbox(2.3, 0.36, 0.19, 0.07, d), m.indigo)
    .add(rbox(0.15, 0.4, 0.21, 0.055, d), m.terracotta, { p: [1.18, 0, 0] })
    .add(rbox(0.15, 0.4, 0.21, 0.055, d), m.terracotta, { p: [-1.18, 0, 0] })
    .add(rbox(0.42, 0.16, 0.21, 0.05, d), m.cream, { p: [-0.55, 0, 0] })
    .add(rbox(0.42, 0.16, 0.21, 0.05, d), m.cream, { p: [0.55, 0, 0] })
    .build();
}

function buildScrewdriver(m: MaterialPresets, d: Detail): THREE.Group {
  const profile = [
    new THREE.Vector2(0.001, -0.42),
    new THREE.Vector2(0.15, -0.4),
    new THREE.Vector2(0.21, -0.2),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.2, 0.18),
    new THREE.Vector2(0.13, 0.3),
    new THREE.Vector2(0.06, 0.34),
    new THREE.Vector2(0.001, 0.35),
  ];
  return new Parts()
    .add(new THREE.CylinderGeometry(0.075, 0.075, 1.35, seg(14, d)), m.steel, { p: [0, 0.55, 0] })
    .add(new THREE.CylinderGeometry(0.075, 0.02, 0.18, seg(14, d)), m.steel, { p: [0, 1.3, 0] })
    .add(new THREE.LatheGeometry(profile, seg(26, d)), m.terracotta, { p: [0, -0.45, 0] })
    .add(new THREE.TorusGeometry(0.2, 0.035, seg(8, d), seg(18, d)), m.terracottaDeep, { p: [0, -0.62, 0], r: [Math.PI / 2, 0, 0] })
    .add(new THREE.TorusGeometry(0.17, 0.035, seg(8, d), seg(18, d)), m.terracottaDeep, { p: [0, -0.28, 0], r: [Math.PI / 2, 0, 0] })
    .build();
}

function buildHardHat(m: MaterialPresets, d: Detail): THREE.Group {
  return new Parts()
    .add(new THREE.SphereGeometry(0.72, seg(30, d), seg(18, d), 0, Math.PI * 2, 0, Math.PI * 0.52), m.terracotta, { s: [1, 0.85, 1.15] })
    .add(new THREE.CylinderGeometry(0.92, 0.92, 0.08, seg(30, d)), m.terracotta, { p: [0, 0.02, 0], s: [1, 1, 1.18] })
    .add(rbox(0.15, 0.13, 1.08, 0.05, d), m.terracottaDeep, { p: [0, 0.62, 0] })
    .build();
}

export const TOOL_BUILDERS: Array<{
  name: string;
  build: (m: MaterialPresets, d: Detail) => THREE.Group;
}> = [
  { name: "hammer", build: buildHammer },
  { name: "drill", build: buildDrill },
  { name: "level", build: buildLevel },
  { name: "screwdriver", build: buildScrewdriver },
  { name: "hardhat", build: buildHardHat },
];

/**
 * The verified seal — a lacquered indigo coin with a polished steel edge,
 * struck with the brand emblem artwork (public/badge.png) on both faces like
 * a real struck coin. The emblem is printed on a clearcoat "enamel" layer:
 * studio light still plays across the physical coin underneath.
 */
export function buildSeal(
  m: MaterialPresets,
  badgeTex: THREE.Texture,
): { group: THREE.Group; print: THREE.Group } {
  const group = new THREE.Group();

  // coin body — extruded disc with a soft bevel edge
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 0.24, 64, 1, false),
    m.indigoDeep,
  );
  coin.rotation.x = Math.PI / 2;
  coin.castShadow = true;
  group.add(coin);

  // bevel rim — indigo lacquer edge matching the emblem's blue field
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.075, 24, 72), m.indigoRim);
  rim.position.z = 0.05;
  rim.castShadow = true;
  group.add(rim);

  // the struck emblem: CircleGeometry's default UVs inscribe the circle in
  // the unit square — rescale so the artwork's own rim lands on the coin edge
  const faceGeo = new THREE.CircleGeometry(1.12, 72);
  const uv = faceGeo.attributes.uv as THREE.BufferAttribute;
  const EMBLEM_SPAN = 0.836; // measured: emblem circle as a fraction of the PNG
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      0.5 + (uv.getX(i) - 0.5) * EMBLEM_SPAN,
      0.5 + (uv.getY(i) - 0.5) * EMBLEM_SPAN,
    );
  }
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: badgeTex,
    roughness: 0.4,
    metalness: 0.05,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    // modest env: the enamel must read as *printed color*, not a mirror
    envMapIntensity: 0.42,
  });

  // front + back faces (mirrored, like a struck coin) in one print group —
  // the stamp-in animation scales them together
  const print = new THREE.Group();
  const front = new THREE.Mesh(faceGeo, faceMat);
  front.position.z = 0.125;
  const back = new THREE.Mesh(faceGeo, faceMat);
  back.position.z = -0.125;
  back.rotation.y = Math.PI;
  print.add(front, back);
  group.add(print);

  return { group, print };
}
