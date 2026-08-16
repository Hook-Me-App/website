// Shared MeshPhysicalMaterial presets — the "soft lacquer product" finish.
// One instance per preset, reused across every object (fewer programs, fewer
// draws). The palette is tuned for a LIGHT paper scene: dark values stay in
// small doses (seal, accents), everything large reads bright and warm.
import * as THREE from "three";
import { COLORS } from "../constants";

export interface MaterialPresets {
  indigo: THREE.MeshPhysicalMaterial;
  indigoDeep: THREE.MeshPhysicalMaterial;
  indigoRim: THREE.MeshPhysicalMaterial;
  terracotta: THREE.MeshPhysicalMaterial;
  terracottaDeep: THREE.MeshPhysicalMaterial;
  terracottaInlay: THREE.MeshPhysicalMaterial;
  steel: THREE.MeshPhysicalMaterial;
  charcoal: THREE.MeshPhysicalMaterial;
  cream: THREE.MeshPhysicalMaterial;
  white: THREE.MeshPhysicalMaterial;
}

export function createMaterials(): MaterialPresets {
  const make = (opts: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(opts);
  return {
    // tool bodies — satin indigo lacquer, brighter than brand indigo so it
    // holds up against the paper background
    indigo: make({
      color: 0x3d4c76,
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.35,
    }),
    // seal coin — deep glossy lacquer, the darkest large surface on the page
    indigoDeep: make({
      color: COLORS.indigo,
      roughness: 0.26,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.5,
    }),
    // seal edge — blue lacquer (matches the emblem field), a touch brighter
    // than the coin body so the coin reads as one blue object
    indigoRim: make({
      color: 0x2e3a59,
      roughness: 0.3,
      metalness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.4,
    }),
    // handles / hat — soft terracotta clay
    terracotta: make({
      color: COLORS.terracotta,
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.1,
    }),
    terracottaDeep: make({
      color: COLORS.terracottaDeep,
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.6,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.1,
    }),
    // seal inlay ring — glossy terracotta
    terracottaInlay: make({
      color: 0xfea181,
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.25,
    }),
    // polished steel — bright base color so it reflects the white softboxes
    // and reads as metal on a light scene
    steel: make({
      color: COLORS.steel,
      roughness: 0.22,
      metalness: 0.9,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.7,
    }),
    charcoal: make({
      color: 0x4a5262,
      roughness: 0.4,
      metalness: 0.15,
      clearcoat: 0.4,
      clearcoatRoughness: 0.3,
      envMapIntensity: 1.1,
    }),
    cream: make({
      color: COLORS.cream,
      roughness: 0.55,
      metalness: 0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.95,
    }),
    // seal checkmark — the brightest element on the page
    white: make({
      color: 0xfffdf8,
      roughness: 0.28,
      metalness: 0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.3,
    }),
  };
}

export function disposeMaterials(presets: MaterialPresets): void {
  Object.values(presets).forEach((m) => m.dispose());
}
