// Hero tableau — "The Workshop, photographed".
// One persistent WebGL stage for the hero track only: a small cast of
// soft-lacquer tools arranged like a product shoot on warm paper, and the
// verified seal as the scroll finale. Everything below the hero is DOM craft;
// this loop stops entirely once the track leaves the viewport.
import * as THREE from "three";
import { Spring, easeOutBack, clamp01 } from "../spring";
import { ADAPTIVE, CAMERA, COLORS, HERO, LIGHTING, SEAL, TIERS, type Tier } from "../constants";
import { createRenderer, type RendererHandle } from "./renderer";
import { createStudio, type StudioHandle } from "./studio";
import { createMaterials, disposeMaterials } from "./materials";
import { TOOL_BUILDERS, buildSeal } from "./tools";
import { loadBoostedTexture, createContactShadowTexture } from "./textures";

export interface SceneAnchors {
  heroTrack: HTMLElement;
  /** Where the seal docks for its waitlist reprise. */
  sealDock: HTMLElement | null;
}

export interface SceneHandle {
  setHeroProgress: (p: number) => void;
  setReprise: (t: number) => void;
  setPointer: (x: number, y: number) => void;
  dispose: () => void;
}

interface ToolRig {
  name: string;
  group: THREE.Group;
  from: THREE.Vector3;
  to: THREE.Vector3;
  fromRot: THREE.Euler;
  toRot: THREE.Euler;
  fromScale: number;
  toScale: number;
  bob: number;
  phase: number;
  introAt: number;
  scaleSpring: Spring;
}

function smooth01(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

export async function initScene(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; tier: Tier; anchors: SceneAnchors },
): Promise<SceneHandle | null> {
  const rh: RendererHandle | null = createRenderer(canvas, opts.tier);
  if (!rh) return null;
  const tier = TIERS[opts.tier];
  const narrow = () => window.innerWidth < 900;

  const scene = new THREE.Scene();
  scene.background = null;

  const camera = new THREE.PerspectiveCamera(
    CAMERA.fov,
    window.innerWidth / window.innerHeight,
    CAMERA.near,
    CAMERA.far,
  );

  const studio: StudioHandle = createStudio(rh.renderer, scene);
  studio.setShadowSize(tier.shadowMapSize);

  // Grounding: a painted soft contact shadow under the tableau (no shadow-map
  // noise) plus the key light's real PCF shadows on top of it.
  const shadowTex = createContactShadowTexture();
  const groundMaterial = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: LIGHTING.contactShadow.opacity,
    depthWrite: false,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = LIGHTING.contactShadow.y;
  ground.scale.setScalar(LIGHTING.contactShadow.radius * 2);
  scene.add(ground);
  const shadowCatcher = new THREE.Mesh(
    new THREE.CircleGeometry(LIGHTING.contactShadow.radius, 48),
    new THREE.ShadowMaterial({ color: COLORS.indigo, opacity: 0.12 }),
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = LIGHTING.contactShadow.y + 0.01;
  shadowCatcher.receiveShadow = true;
  scene.add(shadowCatcher);

  const mats = createMaterials();
  const tableau = new THREE.Group();
  scene.add(tableau);

  // ---- the cast: five tools, art-directed placements, no RNG ---------------
  const rigs: ToolRig[] = [];
  const toolMeshes: THREE.Object3D[] = [];
  TOOL_BUILDERS.forEach((def, i) => {
    const tool = def.build(mats, tier.detail);
    tool.userData.isTool = true;
    tableau.add(tool);
    toolMeshes.push(tool);
    rigs.push({
      name: def.name,
      group: tool,
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      fromRot: new THREE.Euler(),
      toRot: new THREE.Euler(),
      fromScale: 1,
      toScale: 1,
      bob: 0,
      phase: i * 1.7,
      introAt: HERO.toolIntroAt + i * HERO.toolIntroStagger,
      scaleSpring: new Spring(1, { stiffness: 200, damping: 18 }),
    });
  });

  const applyLayout = () => {
    const mobile = narrow();
    for (const rig of rigs) {
      const cast = (mobile ? HERO.castMobile : HERO.cast)[rig.name];
      if (!cast) {
        // not part of the mobile composition (e.g. the level) — park it offstage
        rig.fromScale = 0;
        rig.toScale = 0;
        continue;
      }
      const part = (mobile ? HERO.partMobile : HERO.part)[rig.name] ??
        (HERO.part as Record<string, { pos: readonly number[]; rot: readonly number[]; scale: number }>)[rig.name];
      if (!part) continue;
      rig.from.fromArray(cast.pos as unknown as number[]);
      rig.to.fromArray(part.pos as unknown as number[]);
      rig.fromRot.set(cast.rot[0], cast.rot[1], cast.rot[2]);
      rig.toRot.set(part.rot[0], part.rot[1], part.rot[2]);
      rig.fromScale = cast.scale;
      rig.toScale = part.scale;
      rig.bob = cast.bob;
    }
    // grounding shadow follows the tableau's center of mass; on mobile it
    // stays small and light under the tools — never a full-width gray wash
    const cx = mobile ? 0.55 : 4.1;
    ground.position.x = cx;
    shadowCatcher.position.x = cx;
    if (mobile) {
      ground.scale.set(5, 3.1, 1);
      ground.position.z = -0.6;
      groundMaterial.opacity = 0.34;
    } else {
      ground.scale.set(12, 12 * 0.62, 1);
      ground.position.z = 0;
      groundMaterial.opacity = LIGHTING.contactShadow.opacity;
    }
  };
  applyLayout();

  // ---- the seal ------------------------------------------------------------
  const badgeTex = await loadBoostedTexture(`${import.meta.env.BASE_URL}badge.png`).catch(() =>
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}badge.png`),
  );
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  badgeTex.anisotropy = Math.min(rh.renderer.capabilities.getMaxAnisotropy(), 8);
  const seal = buildSeal(mats, badgeTex);
  seal.group.userData.isTool = true;
  seal.group.scale.setScalar(0.0001);
  seal.print.scale.setScalar(0.0001);
  scene.add(seal.group);
  toolMeshes.push(seal.group);

  // ---- state ---------------------------------------------------------------
  let heroProgress = 0;
  let reprise = 0; // 0..1 — seal docked at the waitlist form
  let reprisePos = new THREE.Vector3();
  const pointerNdc = new THREE.Vector2();
  let pointerActive = false;
  const raycaster = new THREE.Raycaster();
  const worldRaycaster = new THREE.Raycaster();
  const worldPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const screenNdc = new THREE.Vector2();
  let hovered: THREE.Object3D | null = null;
  let parX = 0;
  let parY = 0;

  let emaFps = 60;
  let lowTime = 0;
  let shadowDropped = false;
  // last moment the scrub drivers touched the scene — the loop may only park
  // after the scroll chase has fully settled (avoids frozen mid-chase frames
  // when users anchor-jump long distances)
  let lastDrive = performance.now();
  let raf = 0;
  let running = false;
  const timer = new THREE.Timer();
  timer.connect(document);
  const camStart = new THREE.Vector3().fromArray(CAMERA.start.pos);
  const camEnd = new THREE.Vector3().fromArray(CAMERA.end.pos);
  const lookStart = new THREE.Vector3().fromArray(CAMERA.start.look);
  const lookEnd = new THREE.Vector3().fromArray(CAMERA.end.look);
  const camPos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();
  const vPos = new THREE.Vector3();

  /** Map a DOM rect center (+ px offset) to a world point at depth z. */
  const screenToWorld = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => {
    screenNdc.set(x * 2 - 1, 1 - y * 2);
    worldRaycaster.setFromCamera(screenNdc, camera);
    worldPlane.constant = -z;
    return worldRaycaster.ray.intersectPlane(worldPlane, out) ?? out.set(0, 0, z);
  };

  const resolveDock = (out: THREE.Vector3): THREE.Vector3 => {
    const dock = opts.anchors.sealDock;
    const mobile = narrow();
    const z = SEAL.reprise.z;
    if (!dock) return out.set(mobile ? 0 : 8, 0, z);
    const rect = dock.getBoundingClientRect();
    const offset = SEAL.reprise.dockOffsetPx[mobile ? "mobile" : "desktop"];
    return screenToWorld(
      (rect.left + rect.width / 2 + offset[0]) / window.innerWidth,
      (rect.top + rect.height / 2 + offset[1]) / window.innerHeight,
      z,
      out,
    );
  };

  const updateComposition = (time: number, dt: number) => {
    const mobile = narrow();
    const introTime = opts.reducedMotion ? 10 : time;
    const partT = smooth01((heroProgress - HERO.partStart) / (HERO.partEnd - HERO.partStart));
    // Tableau dissolves near the very end of the track (clean handoff to DOM)
    const tableauFade = 1 - smooth01((heroProgress - HERO.fadeOutStart) / (1 - HERO.fadeOutStart));

    rigs.forEach((rig) => {
      const intro = easeOutBack(clamp01((introTime - rig.introAt) / HERO.toolIntroDur));

      // idle: a barely-there bob and yaw drift — alive, never floaty
      const idleY = opts.reducedMotion ? 0 : Math.sin(time * 0.5 + rig.phase) * 0.08 * rig.bob;
      const idleRot = opts.reducedMotion ? 0 : Math.sin(time * 0.3 + rig.phase) * 0.03;

      vPos.copy(rig.from).lerp(rig.to, partT);
      vPos.y += idleY * (1 - partT);
      rig.group.position.copy(vPos);

      const isHovered = rig.group === hovered && !opts.reducedMotion;
      rig.scaleSpring.set(isHovered ? HERO.hoverScale : 1);
      const scale =
        THREE.MathUtils.lerp(rig.fromScale, rig.toScale, partT) *
        intro * tableauFade * rig.scaleSpring.update(dt);
      rig.group.scale.setScalar(Math.max(scale, 0.0001));

      rig.group.rotation.set(
        THREE.MathUtils.lerp(rig.fromRot.x, rig.toRot.x, partT) + idleRot,
        THREE.MathUtils.lerp(rig.fromRot.y, rig.toRot.y, partT) + idleRot * 0.6,
        THREE.MathUtils.lerp(rig.fromRot.z, rig.toRot.z, partT),
      );
    });

    // --- the seal: the finale hero -----------------------------------------
    const sealT = easeOutBack(clamp01((heroProgress - HERO.sealStart) / (HERO.sealEnd - HERO.sealStart)));
    const sealPos = mobile ? SEAL.positionMobile : SEAL.position;

    if (reprise > 0.001) {
      // reprise: docked at the waitlist, slowly presenting itself
      resolveDock(reprisePos);
      seal.group.position.copy(reprisePos);
      seal.group.rotation.set(0, time * SEAL.reprise.spin + Math.sin(time * 0.3) * 0.08, 0);
      const rs = mobile ? SEAL.reprise.scale.mobile : SEAL.reprise.scale.desktop;
      seal.group.scale.setScalar(Math.max(rs * reprise, 0.0001));
      seal.print.scale.setScalar(1);
    } else {
      seal.group.position.set(
        sealPos[0],
        sealPos[1] + (opts.reducedMotion ? 0 : Math.sin(time * 0.4) * 0.06),
        sealPos[2],
      );
      const sealScale = (mobile ? SEAL.scaleMobile : SEAL.scale) *
        Math.max(sealT, 0.0001) * tableauFade;
      seal.group.scale.setScalar(Math.max(sealScale, 0.0001));
      // gentle presentation sway, straightening as it settles
      seal.group.rotation.set(
        0,
        (opts.reducedMotion ? 0 : Math.sin(time * 0.35) * SEAL.idleSpin) * (1 - heroProgress * 0.5) +
          parX * 0.06,
        0,
      );
      seal.group.rotation.x = parY * -0.05;

      // the emblem strikes onto the coin once it has landed
      const [cStart, cEnd] = HERO.checkDraw;
      const stampT = Math.max(
        opts.reducedMotion ? 1 : 0,
        easeOutBack(clamp01((heroProgress - cStart) / (cEnd - cStart))),
      );
      seal.print.scale.setScalar(Math.max(stampT, 0.0001));
    }

    // grounding shadow fades with the tableau (mobile keeps its lighter
    // touch from applyLayout — the per-frame fade must not stomp it)
    const shadowBase = LIGHTING.contactShadow.opacity * (mobile ? 0.68 : 1);
    groundMaterial.opacity = shadowBase * tableauFade * (0.35 + 0.65 * (1 - partT));
  };

  const frame = () => {
    // stop burning frames once the hero track is well off-screen AND the
    // waitlist reprise isn't running AND the scroll chase has settled;
    // observers + scrub updates restart the loop as needed
    if (!opts.reducedMotion) {
      const trackRect = opts.anchors.heroTrack.getBoundingClientRect();
      const dockRect = reprise > 0.001 && opts.anchors.sealDock
        ? opts.anchors.sealDock.getBoundingClientRect()
        : null;
      const trackAway = trackRect.bottom < -200;
      const dockAway = !dockRect || dockRect.bottom < -150 || dockRect.top > window.innerHeight + 150;
      if (trackAway && dockAway && performance.now() - lastDrive > 1500) {
        running = false;
        rh.render(scene, camera, timer.getElapsed()); // one clean resting frame
        return;
      }
    }
    if (!opts.reducedMotion) raf = requestAnimationFrame(frame);

    timer.update();
    const dt = timer.getDelta();
    const time = opts.reducedMotion ? 10 : timer.getElapsed();

    heroCamUpdate(time, dt);

    if (!opts.reducedMotion && pointerActive && heroProgress < HERO.partStart) {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(toolMeshes, true);
      let tool: THREE.Object3D | null = hits[0]?.object ?? null;
      while (tool && !tool.userData.isTool) tool = tool.parent;
      hovered = tool;
    } else {
      hovered = null;
    }

    updateComposition(time, dt);

    if (dt < 0.25 && !opts.reducedMotion) {
      emaFps = emaFps * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
      lowTime = emaFps < ADAPTIVE.fpsFloor ? lowTime + dt : 0;
      if (lowTime > ADAPTIVE.fpsWindow) {
        lowTime = 0;
        if (!rh.stepDown() && !shadowDropped) {
          studio.setShadowSize(512);
          shadowDropped = true;
        }
      }
    }
    rh.render(scene, camera, time);
  };

  const heroCamUpdate = (time: number, dt: number) => {
    camPos.lerpVectors(camStart, camEnd, smooth01(heroProgress));
    lookPos.lerpVectors(lookStart, lookEnd, smooth01(heroProgress));
    const driftWeight = 1 - smooth01(heroProgress);
    parX = THREE.MathUtils.damp(parX, pointerNdc.x * CAMERA.parallaxX * driftWeight, CAMERA.damp, dt);
    parY = THREE.MathUtils.damp(parY, pointerNdc.y * CAMERA.parallaxY * driftWeight, CAMERA.damp, dt);
    camPos.x += parX;
    camPos.y += parY + Math.sin(time * CAMERA.breathRate) * CAMERA.breathAmp * driftWeight;
    camera.position.copy(camPos);
    camera.lookAt(lookPos);
  };

  const start = () => {
    if (running || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  // Reduced motion renders a single static frame; fade the stage out once the
  // hero scrolls away so the frozen tableau never bleeds over later sections.
  if (opts.reducedMotion) {
    const stage = canvas.parentElement as HTMLElement | null;
    if (stage) {
      stage.style.transition = "opacity 0.4s ease";
      const syncStage = () => {
        const rect = opts.anchors.heroTrack.getBoundingClientRect();
        stage.style.opacity = rect.bottom < 40 ? "0" : "1";
      };
      window.addEventListener("scroll", syncStage, { passive: true });
      window.addEventListener("resize", syncStage, { passive: true });
      syncStage();
    }
  }
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVisibility);

  // restart the loop whenever the track or the seal dock re-enters the viewport
  const trackObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) start();
    },
    { rootMargin: "240px 0px" },
  );
  trackObserver.observe(opts.anchors.heroTrack);
  if (opts.anchors.sealDock) trackObserver.observe(opts.anchors.sealDock);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    rh.resize();
    applyLayout();
    start();
  };
  window.addEventListener("resize", onResize);

  let contextInvalidated = false;
  const onContextLost = (event: Event) => {
    event.preventDefault();
    contextInvalidated = true;
    stop();
    document.getElementById("hero-poster")?.classList.add("show");
  };
  const onContextRestored = () => {
    window.location.reload();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  start();

  // Debug hook (?p=… or ?debug): rig state for the screenshot driver.
  if (new URLSearchParams(location.search).has("p") || new URLSearchParams(location.search).has("debug")) {
    (window as unknown as { __hookmeDebug?: unknown }).__hookmeDebug = {
      debugRigs: () =>
        rigs.map((r) => ({
          name: r.name,
          pos: r.group.position.toArray(),
          scale: r.group.scale.x,
          screen: (() => {
            const p = r.group.position.clone().project(camera);
            return [Math.round(((p.x + 1) / 2) * window.innerWidth), Math.round(((1 - p.y) / 2) * window.innerHeight)];
          })(),
        })),
      debugSeal: () => {
        const p = seal.group.position.clone().project(camera);
        return {
          pos: seal.group.position.toArray(),
          scale: seal.group.scale.x,
          screen: [Math.round(((p.x + 1) / 2) * window.innerWidth), Math.round(((1 - p.y) / 2) * window.innerHeight)],
          visible: seal.group.visible,
          cam: { pos: camera.position.toArray(), fov: camera.fov, aspect: camera.aspect, hero: heroProgress },
          dock: (() => {
            const d = opts.anchors.sealDock;
            if (!d) return null;
            const r = d.getBoundingClientRect();
            const w = new THREE.Vector3();
            resolveDock(w);
            const pp = w.clone().project(camera);
            return {
              rect: [Math.round(r.top), Math.round(r.left + r.width / 2)],
              world: w.toArray(),
              reproject: [Math.round(((pp.x + 1) / 2) * window.innerWidth), Math.round(((1 - pp.y) / 2) * window.innerHeight)],
              running,
            };
          })(),
        };
      },
      heroProgress: () => heroProgress,
      reprise: () => reprise,
    };
  }

  return {
    setHeroProgress(p: number) {
      heroProgress = clamp01(p);
      lastDrive = performance.now();
      start();
    },
    setReprise(t: number) {
      reprise = clamp01(t);
      lastDrive = performance.now();
      start();
    },
    setPointer(x: number, y: number) {
      pointerNdc.set(x, y);
      pointerActive = true;
    },
    dispose() {
      stop();
      trackObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      timer.disconnect();
      if (!contextInvalidated) {
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.InstancedMesh) {
            obj.geometry.dispose();
          }
        });
        disposeMaterials(mats);
        badgeTex.dispose();
        ((seal.print.children[0] as THREE.Mesh).material as THREE.Material).dispose();
        groundMaterial.dispose();
        shadowTex.dispose();
        (shadowCatcher.material as THREE.Material).dispose();
        studio.dispose();
        rh.dispose();
      }
    },
  };
}
