// Renderer + composer + color pipeline + adaptive quality.
// Bloom was removed: the scene is LDR and the pass blanked the hero render
// when the loaded models were added (see git history). Finishing pass only.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { TIERS, LIGHTING, POST, type Tier } from "../constants";
import { createFinishingPass } from "./post";

export interface RendererHandle {
  renderer: THREE.WebGLRenderer;
  /** render via composer (always — finishing pass runs on every tier) */
  render: (scene: THREE.Scene, camera: THREE.Camera, time: number) => void;
  resize: () => void;
  /** adaptive-quality step: render scale down */
  stepDown: () => boolean; // false when nothing left to shed
  dispose: () => void;
}

export function createRenderer(canvas: HTMLCanvasElement, tier: Tier): RendererHandle | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // MSAA lives on the composer target instead
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  // color pipeline — the flat-look killer
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LIGHTING.exposure;
  renderer.shadowMap.enabled = true;

  const t = TIERS[tier];
  let scale = t.renderScale;
  const applySize = () => {
    const dpr = Math.min(window.devicePixelRatio, t.dpr) * scale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setPixelRatio(dpr);
    composer.setSize(window.innerWidth, window.innerHeight);
  };

  // HDR composer target with MSAA samples
  const target = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: tier === "C" ? 2 : POST.msaaSamples,
  });
  const composer = new EffectComposer(renderer, target);

  let renderPass: RenderPass | null = null;
  const finishingPass = createFinishingPass();

  const buildChain = (scene: THREE.Scene, camera: THREE.Camera) => {
    composer.passes.forEach((p) => p.dispose?.());
    composer.passes.length = 0;
    renderPass = new RenderPass(scene, camera);
    renderPass.clearAlpha = 0;
    composer.addPass(renderPass);
    composer.addPass(finishingPass); // grain + vignette in linear space
    composer.addPass(new OutputPass()); // MUST stay last: tone mapping + sRGB
  };

  // chain is (re)bound by the scene on init/resize via setScene
  let currentScene: THREE.Scene | null = null;
  let currentCamera: THREE.Camera | null = null;

  const handle: RendererHandle = {
    renderer,
    render(scene, camera, time) {
      if (scene !== currentScene || camera !== currentCamera) {
        currentScene = scene;
        currentCamera = camera;
        buildChain(scene, camera);
      }
      finishingPass.uniforms.uTime!.value = time % 100;
      composer.render();
    },
    resize() {
      applySize();
    },
    stepDown() {
      if (scale > 0.85) {
        scale = 0.85;
        applySize();
        return true;
      }
      return false;
    },
    dispose() {
      composer.passes.forEach((p) => p.dispose?.());
      target.dispose();
      renderer.dispose();
    },
  };

  applySize();
  return handle;
}
