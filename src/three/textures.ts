// Canvas-generated textures. No external assets.
import * as THREE from "three";

/** Soft elliptical contact shadow — grounds the tableau without shadow-map
 *  noise. Painted as a radial gradient with a slightly warm/indigo tint. */
export function createContactShadowTexture(size = 256): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2, size / 2, size * 0.04,
    size / 2, size / 2, size * 0.5,
  );
  grad.addColorStop(0, "rgba(24, 30, 52, 0.85)");
  grad.addColorStop(0.45, "rgba(24, 30, 52, 0.4)");
  grad.addColorStop(0.8, "rgba(24, 30, 52, 0.1)");
  grad.addColorStop(1, "rgba(24, 30, 52, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
