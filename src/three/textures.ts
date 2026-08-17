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
  // warm umber, not black: reads as soft shade on cream paper instead of mud
  grad.addColorStop(0, "rgba(62, 48, 36, 0.8)");
  grad.addColorStop(0.45, "rgba(62, 48, 36, 0.38)");
  grad.addColorStop(0.8, "rgba(62, 48, 36, 0.1)");
  grad.addColorStop(1, "rgba(62, 48, 36, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Load the badge PNG and re-grade it before the first texture upload.
 *
 * The artwork ships with a muted slate field (the blue is literally
 * desaturated in the file: ~(67,72,87) where brand indigo would be
 * (24,36,66)); env light + ACES tone mapping push it further, so the coin
 * reads as silver/gray. On upload we: 1) mildly boost all chroma (terracotta
 * included), and 2) repaint the dark blue-family pixels as brand indigo,
 * preserving local luminance so the emblem stays legible. Cream, grays and
 * terracotta are left alone. The source file is never touched. Resolves
 * only after the canvas is fully painted, so the texture uploads exactly
 * once at its final size (no resize-after-upload glitches on WebKit). */
export function loadBoostedTexture(src: string): Promise<THREE.CanvasTexture> {
  const INDIGO = { r: 0.36, g: 0.42, b: 1.0 }; // hue shape of brand indigo
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          const tex = new THREE.Texture(img);
          tex.colorSpace = THREE.SRGBColorSpace;
          resolve(tex as unknown as THREE.CanvasTexture);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = id.data;
        const indigoLum = (INDIGO.r + INDIGO.g + INDIGO.b) / 3;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i] / 255;
          const g = d[i + 1] / 255;
          const b = d[i + 2] / 255;
          const lum = (r + g + b) / 3;
          // mild global chroma boost (terracotta + cream edges stay natural)
          const mx = Math.max(r, g, b);
          const mn = Math.min(r, g, b);
          let s = 0;
          let h = 0;
          if (mx !== mn) {
            const c = mx - mn;
            s = lum > 0.5 ? c / (2 - mx - mn) : c / (mx + mn);
            if (mx === r) h = ((g - b) / c + (g < b ? 6 : 0)) / 6;
            else if (mx === g) h = ((b - r) / c + 2) / 6;
            else h = ((r - g) / c + 4) / 6;
          }
          s = Math.min(1, s * 1.22);
          const q = lum < 0.5 ? lum * (1 + s) : lum + s - lum * s;
          const p = 2 * lum - q;
          const H2R = (t: number) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
          };
          let rr = H2R(h + 1 / 3);
          let gg = H2R(h);
          let bb = H2R(h - 1 / 3);
          // repaint the dark blue family as brand indigo (field + any dark
          // blue detail), luminance-preserving so lettering keeps contrast
          const blueDominant = bb > Math.max(rr, gg) + 0.06;
          const darkBlue = lum < 0.55;
          if (blueDominant && darkBlue) {
            const outLum = lum * 0.62;
            const f = outLum / indigoLum;
            rr = INDIGO.r * f;
            gg = INDIGO.g * f;
            bb = INDIGO.b * f;
          }
          d[i] = Math.round(Math.min(255, rr * 255));
          d[i + 1] = Math.round(Math.min(255, gg * 255));
          d[i + 2] = Math.round(Math.min(255, bb * 255));
        }
        ctx.putImageData(id, 0, 0);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        resolve(tex);
      } catch (e) {
        reject(e as Error);
      }
    };
    img.src = src;
  });
}
