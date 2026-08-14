// Shared MeshPhysicalMaterial presets — the "clay render + lacquer" finish.
// One instance per preset, reused across every tool (fewer programs, fewer draws).
import * as THREE from "three";
import { COLORS } from "../constants";

export interface MaterialPresets {
  indigo: THREE.MeshPhysicalMaterial;
  indigoDeep: THREE.MeshPhysicalMaterial;
  terracotta: THREE.MeshPhysicalMaterial;
  terracottaDeep: THREE.MeshPhysicalMaterial;
  steel: THREE.MeshPhysicalMaterial;
  charcoal: THREE.MeshPhysicalMaterial;
  cream: THREE.MeshPhysicalMaterial;
  white: THREE.MeshPhysicalMaterial;
}

export function createMaterials(): MaterialPresets {
  const make = (opts: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(opts);
  return {
    // tool bodies — satin lacquer
    indigo: make({
      color: COLORS.indigoContainer,
      roughness: 0.35,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.2,
    }),
    // badge hex — glossy deep lacquer
    indigoDeep: make({
      color: COLORS.indigo,
      roughness: 0.3,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.3,
    }),
    // handles / hat / roller — soft terracotta clay
    terracotta: make({
      color: COLORS.terracotta,
      roughness: 0.45,
      metalness: 0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      envMapIntensity: 1.0,
    }),
    terracottaDeep: make({
      color: COLORS.terracottaDeep,
      roughness: 0.4,
      metalness: 0,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.0,
    }),
    // heads / blades / jaws — brushed steel with anisotropic streaks
    steel: make({
      color: COLORS.steel,
      roughness: 0.28,
      metalness: 0.65,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.4,
      anisotropy: 0.4,
      anisotropyRotation: 0.6,
    }),
    charcoal: make({
      color: COLORS.charcoal,
      roughness: 0.45,
      metalness: 0.15,
      clearcoat: 0.3,
      clearcoatRoughness: 0.35,
      envMapIntensity: 0.9,
    }),
    cream: make({
      color: COLORS.cream,
      roughness: 0.65,
      metalness: 0,
      clearcoat: 0.15,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.8,
    }),
    // badge checkmark — bright, bloom-friendly
    white: make({
      color: COLORS.white,
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.2,
      emissive: COLORS.white,
      emissiveIntensity: 0.12,
    }),
  };
}

export function disposeMaterials(presets: MaterialPresets): void {
  Object.values(presets).forEach((m) => m.dispose());
}
