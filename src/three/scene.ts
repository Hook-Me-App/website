// Persistent page-level Three.js story: tool stations anchored to the layout
// with a calm post-hero camera, and a final footer toolkit lockup.
import * as THREE from "three";
import { Spring, easeOutBack, clamp01 } from "../spring";
import {
  ADAPTIVE,
  CAMERA,
  COLORS,
  HERO,
  LIGHTING,
  MOTION,
  PAGE_3D,
  TIERS,
  type PageSectionName,
  type Tier,
} from "../constants";
import { createRenderer, type RendererHandle } from "./renderer";
import { createStudio, type StudioHandle } from "./studio";
import { createMaterials, disposeMaterials } from "./materials";
import { TOOL_BUILDERS, buildBadge } from "./tools";
import { createGlowTexture } from "./textures";

export interface SceneAnchors {
  heroTrack: HTMLElement;
  sections: Record<PageSectionName, HTMLElement>;
  stepDocks: Record<string, HTMLElement>;
  stations: Record<string, HTMLElement>;
}

export interface SceneHandle {
  setHeroProgress: (p: number) => void;
  setPageProgress: (p: number) => void;
  refreshLayout: () => void;
  setPointer: (x: number, y: number) => void;
  dispose: () => void;
}

interface ToolRig {
  name: string;
  group: THREE.Group;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  phase: number;
  rotSpeed: number;
  liftK: number;
  scaleSpring: Spring;
  tiltX: Spring;
  tiltY: Spring;
  baseScale: number;
  introAt: number;
}

interface SectionKeyframe {
  name: PageSectionName;
  at: number;
}

interface SectionBounds {
  top: number;
  height: number;
}

interface LayoutSnapshot {
  maxScroll: number;
  heroExit: number;
  keys: SectionKeyframe[];
  sections: Record<PageSectionName, SectionBounds>;
}

interface PageSample {
  amount: number;
  from: PageSectionName;
  to: PageSectionName;
  visualScrollY: number;
  howWeight: number;
  howProgress: number;
  statsWindow: number;
  differenceWindow: number;
  serviceWindow: number;
  safetyWindow: number;
  waitlistWindow: number;
  serviceLocalT: number;
  safetyBlend: number;
  finalWeight: number;
  footerWeight: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smooth01(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function quadraticPoint(
  start: THREE.Vector3,
  control: THREE.Vector3,
  end: THREE.Vector3,
  t: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const inv = 1 - t;
  return out
    .copy(start)
    .multiplyScalar(inv * inv)
    .addScaledVector(control, 2 * inv * t)
    .addScaledVector(end, t * t);
}

export function initScene(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; tier: Tier; anchors: SceneAnchors },
): SceneHandle | null {
  const rh: RendererHandle | null = createRenderer(canvas, opts.tier);
  if (!rh) return null;
  const tier = TIERS[opts.tier];

  const scene = new THREE.Scene();
  scene.background = null;
  const fog = new THREE.Fog(COLORS.paper, 24, 54);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(
    CAMERA.fov,
    window.innerWidth / window.innerHeight,
    CAMERA.near,
    CAMERA.far,
  );

  const studio: StudioHandle = createStudio(rh.renderer, scene);
  studio.setShadowSize(tier.shadowMapSize);

  const groundMaterial = new THREE.ShadowMaterial({
    color: COLORS.indigo,
    opacity: LIGHTING.contactShadow.opacity,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(LIGHTING.contactShadow.radius, 48), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = LIGHTING.contactShadow.y;
  ground.receiveShadow = true;
  scene.add(ground);

  const focusLight = new THREE.PointLight(COLORS.terracotta, 0, 11, 2);
  scene.add(focusLight);

  const mats = createMaterials();
  const glowTex = createGlowTexture();
  const rng = mulberry32(2024);
  const constellation = new THREE.Group();
  scene.add(constellation);

  const rigs: ToolRig[] = [];
  const toolMeshes: THREE.Object3D[] = [];
  const n = TOOL_BUILDERS.length;
  TOOL_BUILDERS.forEach((def, i) => {
    const tool = def.build(mats, tier.detail);
    const angle = (i / n) * Math.PI * 2 + 0.35;
    const radius = HERO.ringRadius + (rng() - 0.5) * 2.2;
    const basePos = new THREE.Vector3(
      Math.cos(angle) * radius,
      0.6 + rng() * 3.6,
      Math.sin(angle) * radius * 0.5 + (rng() - 0.5) * 2,
    );
    let baseScale = 1.15 + rng() * 0.35;
    if (def.name === "hammer") {
      basePos.set(4.8, 1.1, 3.2);
      baseScale *= 1.3;
    }

    const baseRot = new THREE.Euler((rng() - 0.5) * 0.5, rng() * Math.PI * 2, (rng() - 0.5) * 0.4);
    tool.scale.setScalar(0.0001);
    tool.position.copy(basePos);
    tool.rotation.copy(baseRot);
    tool.userData.isTool = true;
    constellation.add(tool);
    rigs.push({
      name: def.name,
      group: tool,
      basePos,
      baseRot,
      phase: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 0.35,
      liftK: 0.6 + rng() * 1.4,
      scaleSpring: new Spring(1, MOTION.hoverSpring),
      tiltX: new Spring(0, MOTION.hoverSpring),
      tiltY: new Spring(0, MOTION.hoverSpring),
      baseScale,
      introAt: HERO.toolIntroAt + i * HERO.toolIntroStagger,
    });
    toolMeshes.push(tool);
  });

  const badge = buildBadge(mats, glowTex);
  const badgeGlow = badge.group.children.find((child): child is THREE.Sprite => child instanceof THREE.Sprite);
  badge.group.scale.setScalar(0.0001);
  constellation.add(badge.group);

  const shockMaterial = new THREE.MeshBasicMaterial({
    color: COLORS.terracotta,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), shockMaterial);
  constellation.add(shock);
  let shockAt: number | null = null;

  const sphereCount = 12;
  const sphereMat = new THREE.MeshPhysicalMaterial({
    roughness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.1,
  });
  const spheres = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), sphereMat, sphereCount);
  spheres.castShadow = true;
  const sphereData: Array<{ pos: THREE.Vector3; r: number; phase: number; speed: number }> = [];
  const sphereColors = [COLORS.terracotta, COLORS.indigoContainer, COLORS.cream];
  const tmpMat = new THREE.Matrix4();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < sphereCount; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 8.5 + rng() * 4;
    sphereData.push({
      pos: new THREE.Vector3(Math.cos(angle) * radius, 0.5 + rng() * 5.5, Math.sin(angle) * radius * 0.55 - 1.5),
      r: 0.14 + rng() * 0.18,
      phase: rng() * Math.PI * 2,
      speed: 0.5 + rng() * 0.6,
    });
    spheres.setColorAt(i, tmpColor.setHex(sphereColors[i % 3]!));
  }
  if (spheres.instanceColor) spheres.instanceColor.needsUpdate = true;
  constellation.add(spheres);

  const moteCount = tier.motes;
  let motes: THREE.Points | null = null;
  let moteBase: Float32Array | null = null;
  if (moteCount > 0) {
    const positions = new Float32Array(moteCount * 3);
    const colors = new Float32Array(moteCount * 3);
    moteBase = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (rng() - 0.5) * 24;
      positions[i * 3 + 1] = rng() * 7;
      positions[i * 3 + 2] = (rng() - 0.5) * 14;
      moteBase.set(positions.subarray(i * 3, i * 3 + 3), i * 3);
      tmpColor.setHex(i % 3 === 0 ? COLORS.terracotta : COLORS.indigoContainer);
      colors.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    motes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.14,
        map: glowTex,
        transparent: true,
        opacity: 0.2,
        vertexColors: true,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    );
    constellation.add(motes);
  }

  let heroProgress = 0;
  let pageProgress = 0;
  const pointerNdc = new THREE.Vector2();
  let pointerActive = false;
  const raycaster = new THREE.Raycaster();
  const worldRaycaster = new THREE.Raycaster();
  const worldPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const screenNdc = new THREE.Vector2();
  let hovered: THREE.Object3D | null = null;
  let parX = 0;
  let parY = 0;

  const initialSections = {} as Record<PageSectionName, SectionBounds>;
  for (const [name] of PAGE_3D.sectionSelectors) initialSections[name] = { top: 0, height: window.innerHeight };
  let layout: LayoutSnapshot = {
    maxScroll: 1,
    heroExit: 0.25,
    keys: PAGE_3D.sectionSelectors.map(([name], i) => ({ name, at: (i + 1) / 10 })),
    sections: initialSections,
  };

  const refreshLayout = () => {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const heroRect = opts.anchors.heroTrack.getBoundingClientRect();
    const heroTop = heroRect.top + window.scrollY;
    const heroEndScroll = Math.max(heroTop + heroRect.height - window.innerHeight, 0);
    const heroExit = clamp01((heroEndScroll - window.innerHeight * PAGE_3D.heroExitLead) / maxScroll);

    let previous = heroExit + 0.001;
    const sections = {} as Record<PageSectionName, SectionBounds>;
    const keys = PAGE_3D.sectionSelectors.map(([name]) => {
      const el = opts.anchors.sections[name];
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      sections[name] = { top, height: rect.height };
      const targetScroll = top + rect.height * 0.5 - window.innerHeight * 0.5;
      const at = Math.max(clamp01(targetScroll / maxScroll), previous);
      previous = Math.min(at + 0.001, 1);
      return { name, at };
    });

    layout = { maxScroll, heroExit, keys, sections };
  };
  refreshLayout();

  let measureRaf = 0;
  const scheduleMeasure = () => {
    cancelAnimationFrame(measureRaf);
    measureRaf = requestAnimationFrame(refreshLayout);
  };
  const resizeObserver = new ResizeObserver(scheduleMeasure);
  resizeObserver.observe(opts.anchors.heroTrack);
  Object.values(opts.anchors.sections).forEach((section) => resizeObserver.observe(section));

  const keyAt = (name: PageSectionName): number =>
    layout.keys.find((key) => key.name === name)?.at ?? layout.heroExit;

  const samplePage = (): PageSample => {
    const first = layout.keys[0]!;
    const enterSpan = Math.max(first.at - layout.heroExit, 0.001);
    const amount = smooth01((pageProgress - layout.heroExit) / enterSpan);
    let from = first;
    let to = first;

    for (let i = 0; i < layout.keys.length - 1; i++) {
      const a = layout.keys[i]!;
      const b = layout.keys[i + 1]!;
      if (pageProgress >= a.at && pageProgress <= b.at) {
        from = a;
        to = b;
        break;
      }
      if (pageProgress > b.at) {
        from = b;
        to = b;
      }
    }

    const statsAt = keyAt("stats");
    const howAt = keyAt("how");
    const differenceAt = keyAt("difference");
    const visualScrollY = pageProgress * layout.maxScroll;
    const howBounds = layout.sections.how;
    const narrow = window.innerWidth < 900;
    let howWeight: number;
    let howProgress: number;

    if (narrow) {
      // The mobile section is several viewports tall. Dock from its actual
      // entrance through the fourth card instead of waiting for its midpoint.
      const enterStartY = howBounds.top - window.innerHeight * 0.55;
      const enterEndY = howBounds.top;
      const leaveStartY = howBounds.top + howBounds.height - window.innerHeight * 0.45;
      const leaveEndY = howBounds.top + howBounds.height;
      const enterWeight = smooth01(
        (visualScrollY - enterStartY) / Math.max(enterEndY - enterStartY, 1),
      );
      const leaveWeight = 1 - smooth01(
        (visualScrollY - leaveStartY) / Math.max(leaveEndY - leaveStartY, 1),
      );
      howWeight = Math.min(enterWeight, leaveWeight);

      const firstDockEl = opts.anchors.stepDocks[PAGE_3D.howOrder[0]];
      const lastDockEl = opts.anchors.stepDocks[PAGE_3D.howOrder[PAGE_3D.howOrder.length - 1]];
      const readingLineY = visualScrollY + window.innerHeight * 0.48;
      howProgress = firstDockEl && lastDockEl
        ? (() => {
            const firstY = firstDockEl.getBoundingClientRect().top + window.scrollY;
            const lastY = lastDockEl.getBoundingClientRect().top + window.scrollY;
            return clamp01((readingLineY - firstY) / Math.max(lastY - firstY, 1));
          })()
        : 0;
    } else {
      const howEnterStart = THREE.MathUtils.lerp(statsAt, howAt, PAGE_3D.howEnterFromPrevious);
      const howLeaveStart = THREE.MathUtils.lerp(howAt, differenceAt, PAGE_3D.howLeaveTowardNext);
      const enterWeight = smooth01(
        (pageProgress - howEnterStart) / Math.max(howAt - howEnterStart, 0.001),
      );
      const leaveWeight = 1 - smooth01(
        (pageProgress - howLeaveStart) / Math.max(differenceAt - howLeaveStart, 0.001),
      );
      howWeight = Math.min(enterWeight, leaveWeight);
      // Pinned runway (desktop): progress runs 0→1 from the moment the
      // sticky viewport engages until the track releases.
      howProgress = clamp01(
        (visualScrollY - howBounds.top) / Math.max(howBounds.height - window.innerHeight, 1),
      );
    }

    const categoriesAt = keyAt("categories");
    const safetyAt = keyAt("safety");
    const waitlistAt = keyAt("waitlist");
    const faqAt = keyAt("faq");

    // Each station owns a scroll window spanning its section's actual bounds,
    // with soft ramps at the edges. Tools are invisible outside their window,
    // so they can never sit on top of copy.
    const topAt = (name: PageSectionName) => layout.sections[name].top / layout.maxScroll;
    const bottomAt = (name: PageSectionName) =>
      (layout.sections[name].top + layout.sections[name].height) / layout.maxScroll;
    const rampWindow = (startAt: number, endAt: number) => {
      const ramp = Math.max((endAt - startAt) * 0.25, 0.004);
      return (
        smooth01((pageProgress - startAt) / ramp) *
        (1 - smooth01((pageProgress - (endAt - ramp)) / ramp))
      );
    };
    const statsWindow = rampWindow(topAt("stats"), bottomAt("stats"));
    const differenceWindow = rampWindow(topAt("difference"), bottomAt("difference"));
    const serviceWindow = rampWindow(topAt("categories"), bottomAt("pros"));
    const safetyWindow = rampWindow(topAt("safety"), bottomAt("safety"));
    const waitlistWindow = rampWindow(topAt("waitlist"), bottomAt("waitlist"));
    const serviceLocalT = smooth01(
      (pageProgress - categoriesAt) / Math.max(safetyAt - categoriesAt, 0.001),
    );
    const safetyBlend = safetyWindow / Math.max(serviceWindow + safetyWindow, 0.001);

    const finalStart = THREE.MathUtils.lerp(safetyAt, waitlistAt, PAGE_3D.transitionStart);
    const finalWeight = smooth01((pageProgress - finalStart) / Math.max(waitlistAt - finalStart, 0.001));
    const footerAt = keyAt("footer");
    const footerStart = THREE.MathUtils.lerp(faqAt, footerAt, PAGE_3D.transitionStart);
    const footerWeight = smooth01((pageProgress - footerStart) / Math.max(footerAt - footerStart, 0.001));

    return {
      amount,
      from: from.name,
      to: to.name,
      visualScrollY,
      howWeight,
      howProgress,
      statsWindow,
      differenceWindow,
      serviceWindow,
      safetyWindow,
      waitlistWindow,
      serviceLocalT,
      safetyBlend,
      finalWeight,
      footerWeight,
    };
  };

  const screenToWorld = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => {
    screenNdc.set(x * 2 - 1, 1 - y * 2);
    worldRaycaster.setFromCamera(screenNdc, camera);
    worldPlane.constant = -z;
    return worldRaycaster.ray.intersectPlane(worldPlane, out) ?? out.set(0, 0, z);
  };

  // Anchors are measured live against the viewport: this stays correct both
  // while elements scroll normally and while they are stuck inside a pinned
  // scrollytelling runway (How It Works on desktop).
  const resolveDock = (name: string, z: number, out: THREE.Vector3): THREE.Vector3 => {
    const dock = opts.anchors.stepDocks[name];
    if (!dock) return out.set(0, 0, z);
    const rect = dock.getBoundingClientRect();
    const narrow = window.innerWidth < 900;
    const offset = narrow ? PAGE_3D.dockOffsetPx.mobile : PAGE_3D.dockOffsetPx.desktop;
    return screenToWorld(
      (rect.left + rect.width / 2) / window.innerWidth,
      (rect.top + rect.height / 2 + offset) / window.innerHeight,
      z,
      out,
    );
  };

  // Station anchors are invisible DOM points; tools are placed relative to
  // them in screen space, so they ride with their section at any width.
  const resolveStation = (
    name: string,
    offsetPx: readonly [number, number],
    z: number,
    out: THREE.Vector3,
  ): THREE.Vector3 => {
    const anchor = opts.anchors.stations[name];
    if (!anchor) return out.set(0, 0, z);
    const rect = anchor.getBoundingClientRect();
    return screenToWorld(
      (rect.left + rect.width / 2 + offsetPx[0]) / window.innerWidth,
      (rect.top + rect.height / 2 + offsetPx[1]) / window.innerHeight,
      z,
      out,
    );
  };

  const resolveHowBadge = (state: PageSample, out: THREE.Vector3): THREE.Vector3 => {
    const scaled = state.howProgress * (PAGE_3D.howOrder.length - 1);
    const index = Math.min(Math.floor(scaled), PAGE_3D.howOrder.length - 2);
    const t = scaled - index;
    const a = opts.anchors.stepDocks[PAGE_3D.howOrder[index]!];
    const b = opts.anchors.stepDocks[PAGE_3D.howOrder[index + 1]!];
    if (!a || !b) return out.set(0, 0, 0.8);
    const rectA = a.getBoundingClientRect();
    const rectB = b.getBoundingClientRect();
    const narrow = window.innerWidth < 900;
    const dockOffset = narrow ? PAGE_3D.dockOffsetPx.mobile : PAGE_3D.dockOffsetPx.desktop;
    const badgeOffset = narrow ? PAGE_3D.howBadgeOffsetPx.mobile : PAGE_3D.howBadgeOffsetPx.desktop;
    return screenToWorld(
      THREE.MathUtils.lerp(rectA.left + rectA.width / 2, rectB.left + rectB.width / 2, t) /
        window.innerWidth,
      (THREE.MathUtils.lerp(rectA.top + rectA.height / 2, rectB.top + rectB.height / 2, t) +
        dockOffset + badgeOffset) / window.innerHeight,
      0.9,
      out,
    );
  };

  let emaFps = 60;
  let lowTime = 0;
  let shadowDropped = false;
  let raf = 0;
  let running = false;
  const timer = new THREE.Timer();
  timer.connect(document);
  const camStart = new THREE.Vector3().fromArray(CAMERA.start.pos);
  const camEnd = new THREE.Vector3().fromArray(CAMERA.end.pos);
  const lookStart = new THREE.Vector3().fromArray(CAMERA.start.look);
  const lookEnd = new THREE.Vector3().fromArray(CAMERA.end.look);
  const camPos = new THREE.Vector3();
  const heroCamPos = new THREE.Vector3();
  const pageCamPos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();
  const heroLookPos = new THREE.Vector3();
  const pageLookPos = new THREE.Vector3();
  const rotRad = THREE.MathUtils.degToRad(HERO.rotationDeg);
  const axisY = new THREE.Vector3(0, 1, 0);
  const vHero = new THREE.Vector3();
  const vWorkshop = new THREE.Vector3();
  const vDock = new THREE.Vector3();
  const vControl = new THREE.Vector3();
  const vPage = new THREE.Vector3();
  const vFinal = new THREE.Vector3();
  const vBadgeTarget = new THREE.Vector3();
  const vFooterBadge = new THREE.Vector3();
  const badgeArcOffset = new THREE.Vector3(0, 1.2, 2.5);
  const heroOffset = new THREE.Vector3();
  const instanceScale = new THREE.Vector3();
  const instanceQuat = new THREE.Quaternion();

  const updateComposition = (time: number, state: PageSample, dt: number) => {
    const narrow = window.innerWidth < 900;
    const offsetX = narrow ? 0 : HERO.layout.desktopOffsetX;
    const offsetY = narrow ? HERO.layout.mobileOffsetY : HERO.layout.desktopOffsetY;
    const heroXScale = narrow ? 1 : HERO.layout.desktopXScale;
    const spread = 1 + heroProgress * (HERO.spread - 1);
    const heroYaw = heroProgress * rotRad;
    heroOffset.set(offsetX, offsetY, 0);
    const introTime = opts.reducedMotion ? 10 : time;

    rigs.forEach((rig, i) => {
      const intro = easeOutBack(clamp01((introTime - rig.introAt) / HERO.toolIntroDur));
      vHero
        .set(
          rig.basePos.x * spread * heroXScale,
          rig.basePos.y + heroProgress * rig.liftK,
          rig.basePos.z * spread,
        )
        .applyAxisAngle(axisY, heroYaw)
        .add(heroOffset);

      const transform = PAGE_3D.workshop.tools[rig.name]!;
      const assignment = (PAGE_3D.howAssignments as Record<string, number | undefined>)[rig.name];
      const isTop = assignment !== undefined;
      const isHardhat = rig.name === "hardhat";
      const weight = Math.max(
        1 - state.amount, // hero toolkit stays visible through the handoff
        isTop
          ? Math.max(state.statsWindow, state.howWeight, state.footerWeight)
          : isHardhat
            ? Math.max(state.serviceWindow, state.safetyWindow, state.footerWeight)
            : Math.max(state.serviceWindow, state.footerWeight),
      );
      const tier = narrow
        ? ("mobile" as const)
        : window.innerWidth < PAGE_3D.laptopBreakpoint
          ? ("laptop" as const)
          : ("wide" as const);
      const tierScale = PAGE_3D.tierScale[tier];
      const tierOffsets = narrow ? "mobile" : "desktop";
      const z = transform.position[2];

      if (isTop) {
        const offsets = PAGE_3D.stationAnchors.stats.offsets[tierOffsets] as Record<
          string,
          readonly [number, number]
        >;
        const offset = offsets[rig.name] ?? [0, 0];
        resolveStation("stats", offset, z, vWorkshop);
        if (state.howWeight > 0) {
          resolveDock(rig.name, z, vDock);
          vWorkshop.lerp(vDock, state.howWeight);
        }
      } else {
        const offsets = PAGE_3D.stationAnchors.service.offsets[tierOffsets] as Record<
          string,
          readonly [number, number]
        >;
        const offset = offsets[rig.name] ?? [0, 0];
        resolveStation("service-a", offset, z, vWorkshop);
        resolveStation("service-b", offset, z, vDock);
        vWorkshop.lerp(vDock, state.serviceLocalT);
        if (isHardhat && state.safetyBlend > 0) {
          const safetyOffset = PAGE_3D.stationAnchors.safety.offsets[tierOffsets].hardhat;
          resolveStation("safety", safetyOffset, z, vDock);
          vWorkshop.lerp(vDock, state.safetyBlend);
        }
      }
      // Footer: the whole toolkit regathers into the world lockup.
      vDock.fromArray(narrow ? transform.mobilePosition : transform.position);
      vWorkshop.lerp(vDock, state.footerWeight);

      const focus = assignment === undefined
        ? 0
        : Math.max(0, 1 - Math.abs(state.howProgress * (PAGE_3D.howOrder.length - 1) - assignment));

      // One coordinated hero-to-workshop move. Individual depth arcs keep the
      // handoff readable and avoid the old straight-line crossing scramble.
      vControl.lerpVectors(vHero, vWorkshop, 0.5);
      vControl.y += 1.6 + (i % 3) * 0.25;
      vControl.z += 3.2 + i * 0.18;
      quadraticPoint(vHero, vControl, vWorkshop, state.amount, vFinal);
      rig.group.position.copy(vFinal);

      const heroScale = intro * rig.baseScale * (narrow ? HERO.layout.mobileHeroScale : 1);
      const quietScale = transform.scale * tierScale;
      const dockScale = transform.scale * (
        narrow ? PAGE_3D.howDockScale.mobile : PAGE_3D.howDockScale.desktop
      );
      const pageScale = THREE.MathUtils.lerp(quietScale, dockScale, state.howWeight) *
        THREE.MathUtils.lerp(
          1,
          PAGE_3D.footerToolScale[narrow ? "mobile" : "desktop"],
          state.footerWeight,
        ) *
        (1 + focus * PAGE_3D.howFocusScale * state.howWeight);
      const isHovered = rig.group === hovered;
      rig.scaleSpring.set(isHovered ? HERO.hoverScale : 1);
      rig.tiltX.set(isHovered ? -pointerNdc.y * 0.14 : 0);
      rig.tiltY.set(isHovered ? pointerNdc.x * 0.14 : 0);
      const scale = THREE.MathUtils.lerp(heroScale, pageScale, state.amount) *
        weight * rig.scaleSpring.update(dt);
      rig.group.scale.setScalar(Math.max(scale, 0.0001));

      const [pageRx, pageRy, pageRz] = transform.rotation;
      rig.group.rotation.set(
        THREE.MathUtils.lerp(
          rig.baseRot.x + Math.sin(time * 0.4 + rig.phase) * 0.06,
          pageRx,
          state.amount,
        ) + rig.tiltX.update(dt),
        THREE.MathUtils.lerp(
          rig.baseRot.y + time * rig.rotSpeed + heroProgress * 0.9,
          pageRy,
          state.amount,
        ) + rig.tiltY.update(dt),
        THREE.MathUtils.lerp(
          rig.baseRot.z + Math.cos(time * 0.5 + rig.phase) * 0.05,
          pageRz,
          state.amount,
        ),
      );
    });

    const badgeIntro = easeOutBack(clamp01((introTime - HERO.badgeIntroAt) / HERO.badgeIntroDur));
    const [aStart, aEnd] = HERO.badgeAssemble;
    const scrollAssemble = easeOutBack(clamp01((heroProgress - aStart) / (aEnd - aStart)));
    const heroBadgeScale = Math.max(
      Math.min(badgeIntro + scrollAssemble, 1) *
        (1 + heroProgress * 0.5) *
        (narrow ? HERO.layout.mobileBadgeScale : 1),
      0.0001,
    );
    if (narrow) screenToWorld(0.84, 0.78, 0, vHero);
    else vHero.set(offsetX, 2.3 + offsetY + heroProgress * 0.9, 0);

    // The badge is the traveling token: hero, How docks, Difference, Waitlist,
    // and the footer lockup. It stays hidden between those beats.
    const badgeVisible = Math.max(
      1 - state.amount,
      state.howWeight,
      state.differenceWindow,
      state.waitlistWindow,
      state.footerWeight,
    );
    resolveStation("difference", [0, 0], 0.8, vPage);
    if (state.howWeight > 0) {
      resolveHowBadge(state, vBadgeTarget);
      vPage.lerp(vBadgeTarget, state.howWeight);
    }
    const footerBadge = narrow ? PAGE_3D.footerBadge.mobile : PAGE_3D.footerBadge.desktop;
    const finalBadge = narrow ? PAGE_3D.finalBadge.mobile : PAGE_3D.finalBadge.desktop;
    resolveStation("waitlist", [0, 0], finalBadge[2], vFinal);
    screenToWorld(footerBadge[0], footerBadge[1], footerBadge[2], vFooterBadge);
    vFinal.lerp(vFooterBadge, state.footerWeight);
    vPage.lerp(vFinal, state.finalWeight);

    vControl.lerpVectors(vHero, vPage, 0.5).add(badgeArcOffset);
    quadraticPoint(vHero, vControl, vPage, state.amount, vBadgeTarget);
    badge.group.position.copy(vBadgeTarget);

    const howBadgeScale = narrow ? PAGE_3D.howBadgeScale.mobile : PAGE_3D.howBadgeScale.desktop;
    const tier = narrow
      ? ("mobile" as const)
      : window.innerWidth < PAGE_3D.laptopBreakpoint
        ? ("laptop" as const)
        : ("wide" as const);
    let pageBadgeScale = THREE.MathUtils.lerp(
      PAGE_3D.badgeAnchorScale[tier],
      howBadgeScale,
      state.howWeight,
    );
    pageBadgeScale = THREE.MathUtils.lerp(pageBadgeScale, finalBadge[3], state.finalWeight);
    pageBadgeScale = THREE.MathUtils.lerp(pageBadgeScale, footerBadge[3], state.footerWeight);
    badge.group.scale.setScalar(
      Math.max(THREE.MathUtils.lerp(heroBadgeScale, pageBadgeScale, state.amount) * badgeVisible, 0.0001),
    );
    badge.group.rotation.set(
      0,
      THREE.MathUtils.lerp(Math.sin(time * 0.45) * 0.14, 0.08, state.amount),
      0,
    );

    const loadCheck = easeOutBack(clamp01((introTime - HERO.badgeIntroAt - 0.55) / 0.55)) * 0.55;
    const [cStart, cEnd] = HERO.checkDraw;
    const scrollCheck = easeOutBack(clamp01((heroProgress - cStart) / (cEnd - cStart)));
    const checkT = Math.max(loadCheck, scrollCheck, state.amount);
    for (const part of badge.checkParts) part.scale.setScalar(Math.max(checkT, 0.0001));
    if (badgeGlow) {
      (badgeGlow.material as THREE.SpriteMaterial).opacity =
        0.35 + 0.25 * Math.max(
          state.finalWeight,
          state.differenceWindow,
          state.waitlistWindow,
          state.howWeight * 0.5,
        );
    }

    focusLight.position.copy(badge.group.position);
    focusLight.position.z += 3;
    focusLight.intensity = state.amount *
      (0.55 + state.howWeight * 1.4 + state.finalWeight * 0.75 +
        state.differenceWindow * 0.9 + state.waitlistWindow * 0.9);

    if (heroProgress >= HERO.shockwaveAt && shockAt === null && state.amount < 0.2) shockAt = time;
    if (heroProgress < HERO.shockwaveAt - 0.1) shockAt = null;
    if (shockAt !== null && state.amount < 0.3) {
      const t01 = clamp01((time - shockAt) / 0.9);
      shock.position.copy(badge.group.position);
      shock.scale.setScalar(1 + easeOutBack(t01) * 6);
      shockMaterial.opacity = 0.55 * (1 - t01) * (1 - state.amount / 0.3);
      shock.rotation.copy(badge.group.rotation);
    } else {
      shockMaterial.opacity = 0;
    }

    groundMaterial.opacity = LIGHTING.contactShadow.opacity * (1 - state.amount);
    fog.near = THREE.MathUtils.lerp(24, 120, state.amount);
    fog.far = THREE.MathUtils.lerp(54, 220, state.amount);

    const heroAccentWeight = 1 - state.amount;
    for (let i = 0; i < sphereCount; i++) {
      const sphere = sphereData[i]!;
      vPage.copy(sphere.pos).applyAxisAngle(axisY, heroYaw * heroAccentWeight);
      heroOffset.set(offsetX * heroAccentWeight, offsetY * heroAccentWeight, 0);
      vPage.add(heroOffset);
      vPage.y += Math.sin(time * sphere.speed + sphere.phase) * 0.35 * heroAccentWeight;
      const heroAccentScale = narrow ? HERO.layout.mobileAccentScale : 1;
      instanceScale.setScalar(sphere.r * heroAccentScale * heroAccentWeight);
      tmpMat.compose(vPage, instanceQuat, instanceScale);
      spheres.setMatrixAt(i, tmpMat);
    }
    spheres.instanceMatrix.needsUpdate = true;

    if (motes && moteBase) {
      motes.visible = !narrow && state.amount < 0.12;
      if (motes.visible) {
        const attr = motes.geometry.getAttribute("position") as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          attr.setY(i, moteBase[i * 3 + 1]! + Math.sin(time * 0.4 + i * 1.7) * 0.35 * heroAccentWeight);
        }
        attr.needsUpdate = true;
        motes.rotation.y = time * 0.01 * heroAccentWeight;
      }
    }
  };

  const frame = () => {
    if (opts.reducedMotion) running = false;
    else raf = requestAnimationFrame(frame);

    timer.update();
    const dt = timer.getDelta();
    const time = opts.reducedMotion ? 10 : timer.getElapsed();
    const state = samplePage();
    const narrow = window.innerWidth < 900;
    const pageCam = narrow ? PAGE_3D.pageCamera.mobile : PAGE_3D.pageCamera.desktop;
    const pageLook = narrow ? PAGE_3D.pageLook.mobile : PAGE_3D.pageLook.desktop;

    heroCamPos.lerpVectors(camStart, camEnd, heroProgress);
    pageCamPos.fromArray(pageCam);
    camPos.lerpVectors(heroCamPos, pageCamPos, state.amount);
    heroLookPos.lerpVectors(lookStart, lookEnd, heroProgress);
    pageLookPos.fromArray(pageLook);
    lookPos.lerpVectors(heroLookPos, pageLookPos, state.amount);

    const heroWeight = 1 - state.amount;
    parX = THREE.MathUtils.damp(parX, pointerNdc.x * CAMERA.parallaxX * heroWeight, CAMERA.damp, dt);
    parY = THREE.MathUtils.damp(parY, pointerNdc.y * CAMERA.parallaxY * heroWeight, CAMERA.damp, dt);
    camPos.x += parX;
    camPos.y += parY + Math.sin(time * CAMERA.breathRate) * CAMERA.breathAmp * heroWeight;
    camera.position.copy(camPos);
    camera.lookAt(lookPos);

    const interactive =
      !opts.reducedMotion &&
      pointerActive &&
      (state.amount < 0.25 || state.from === "categories" || state.to === "categories");
    if (interactive) {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(toolMeshes, true);
      let tool: THREE.Object3D | null = hits[0]?.object ?? null;
      while (tool && !tool.userData.isTool) tool = tool.parent;
      hovered = tool;
    } else {
      hovered = null;
    }

    updateComposition(time, state, dt);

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
    rh.setBloomWeight(1 - state.amount);
    rh.render(scene, camera, time * (1 - state.amount));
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
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVisibility);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    rh.resize();
    refreshLayout();
    if (opts.reducedMotion) start();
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
    // Three/composer resources belong to the old context. A clean scene rebuild
    // avoids cross-context deletion warnings and stale post-processing targets.
    window.location.reload();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  start();

  return {
    setHeroProgress(p: number) {
      heroProgress = clamp01(p);
      if (opts.reducedMotion) start();
    },
    setPageProgress(p: number) {
      pageProgress = clamp01(p);
      if (opts.reducedMotion) start();
    },
    refreshLayout() {
      refreshLayout();
      if (opts.reducedMotion) start();
    },
    setPointer(x: number, y: number) {
      pointerNdc.set(x, y);
      pointerActive = true;
    },
    dispose() {
      stop();
      cancelAnimationFrame(measureRaf);
      resizeObserver.disconnect();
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
          if (obj instanceof THREE.Sprite) obj.material.dispose();
        });
        disposeMaterials(mats);
        groundMaterial.dispose();
        shockMaterial.dispose();
        if (motes) (motes.material as THREE.Material).dispose();
        sphereMat.dispose();
        glowTex.dispose();
        studio.dispose();
        rh.dispose();
      }
    },
  };
}
