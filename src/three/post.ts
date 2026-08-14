// Post-processing: bloom (tier A) + film grain / vignette finishing pass.
import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { POST } from "../constants";

/** Grain + vignette — the "tactile paper" finish. Runs on every tier. */
export function createFinishingPass(): ShaderPass {
  return new ShaderPass(
    new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uTime: { value: 0 },
        uGrain: { value: POST.grain },
        uVignette: { value: POST.vignette },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D tDiffuse;
        uniform float uTime;
        uniform float uGrain;
        uniform float uVignette;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7)) + uTime * 61.7) * 43758.5453123);
        }

        void main() {
          vec4 col = texture2D(tDiffuse, vUv);
          // animated film grain
          col.rgb += (hash(vUv * vec2(1920.0, 1080.0)) - 0.5) * uGrain;
          // gentle vignette (kept subtle on the light paper theme)
          float d = distance(vUv, vec2(0.5, 0.46));
          float vignette = 1.0 - smoothstep(0.45, 1.25, d * 1.35);
          col.rgb *= mix(1.0, vignette, uVignette);
          gl_FragColor = col;
        }
      `,
    }),
  );
}
