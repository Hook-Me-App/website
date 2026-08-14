// Studio lighting: custom PMREM "lightformer" environment + direct lights.
// The environment does the heavy lifting — softboxes simulated by bright planes
// (the production trick for pro-looking product renders with almost no cost).
import * as THREE from "three";
import { LIGHTING } from "../constants";

export interface StudioHandle {
  environment: THREE.Texture;
  key: THREE.DirectionalLight;
  setShadowSize: (px: number) => void;
  dispose: () => void;
}

export function createStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene): StudioHandle {
  // --- environment: a scene of lightformers, rendered once through PMREM -----
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(LIGHTING.envBase);

  for (const f of LIGHTING.formers) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(f.color).multiplyScalar(f.intensity), // HDR values
      side: THREE.DoubleSide,
    });
    const former = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), mat);
    former.position.set(f.pos[0], f.pos[1], f.pos[2]);
    former.lookAt(0, 0, 0);
    envScene.add(former);
  }

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environment = environment;
  pmrem.dispose();
  envScene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });

  // --- direct lights ---------------------------------------------------------
  const hemi = new THREE.HemisphereLight(
    LIGHTING.hemi.sky,
    LIGHTING.hemi.ground,
    LIGHTING.hemi.intensity,
  );
  scene.add(hemi);

  const key = new THREE.DirectionalLight(LIGHTING.key.color, LIGHTING.key.intensity);
  key.position.set(LIGHTING.key.position[0], LIGHTING.key.position[1], LIGHTING.key.position[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -18;
  key.shadow.camera.right = 18;
  key.shadow.camera.top = 18;
  key.shadow.camera.bottom = -18;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 45;
  key.shadow.radius = LIGHTING.key.shadowRadius;
  key.shadow.bias = -0.0002;
  scene.add(key);

  const rim = new THREE.DirectionalLight(LIGHTING.rim.color, LIGHTING.rim.intensity);
  rim.position.set(LIGHTING.rim.position[0], LIGHTING.rim.position[1], LIGHTING.rim.position[2]);
  scene.add(rim);

  return {
    environment,
    key,
    setShadowSize(px: number) {
      key.shadow.mapSize.set(px, px);
      if (key.shadow.map) {
        key.shadow.map.dispose();
        key.shadow.map = null; // force re-allocation at new size
      }
    },
    dispose() {
      environment.dispose();
      key.shadow.map?.dispose();
      scene.remove(hemi, key, rim);
    },
  };
}
