// HookMeApp marketing site — bootstrap.
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/fraunces/wonk-italic.css";
import "lenis/dist/lenis.css";
import "./style.css";

import type { Tier } from "./constants";
import type { SceneAnchors, SceneHandle } from "./three/scene";
import { initMotion } from "./motion";
import { initChoreographyTimeline } from "./scroll/timeline";
import { initReveals, initScrollSpy, initSmoothAnchors } from "./scroll";
import { initNav, initStats, initFaq, initCardTilt, initEnterReveals, initMagnetic } from "./sections";
import { initWaitlist } from "./waitlist";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

/** Device tier detection — the invisible engineering that keeps phones smooth. */
function detectTier(): Tier {
  const hc = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const mobile =
    window.matchMedia("(pointer: coarse)").matches || Math.min(window.innerWidth, window.innerHeight) < 700;
  if (!mobile && hc >= 8) return "A";
  if (hc < 4 || (mobile && memory !== undefined && memory <= 4)) return "C";
  return "B";
}

const motion = initMotion(reducedMotion);

// ---------------- hero 3D scene (lazy — never block first paint) ----------------
const canvas = document.getElementById("hero-canvas") as HTMLCanvasElement | null;
const track = document.getElementById("hero-track");
const heroContent = document.getElementById("hero-content");
const scrollHint = document.querySelector<HTMLElement>(".scroll-hint");

const start3D = async () => {
  if (!canvas || !track || !heroContent) return;

  const anchors: SceneAnchors = { heroTrack: track, sealDock: document.getElementById("seal-dock") };

  let scene: SceneHandle | null = null;
  try {
    const mod = await import("./three/scene"); // code-split: three.js loads after first paint
    scene = await mod.initScene(canvas, { reducedMotion, tier: detectTier(), anchors });
  } catch (error) {
    if (import.meta.env.DEV) console.error("HookMeApp WebGL initialization failed", error);
    scene = null;
  }
  if (!scene) {
    document.documentElement.classList.add("webgl-fallback");
    document.getElementById("hero-poster")?.classList.add("show");
    return;
  }

  const params = new URLSearchParams(location.search);
  const debugP = params.get("p");
  if (debugP !== null) document.documentElement.classList.add("instant");

  const timeline = initChoreographyTimeline({
    track,
    heroContent,
    scrollHint,
    finale: document.getElementById("hero-finale"),
    waitlist: document.getElementById("waitlist"),
    onHeroProgress: (p) => scene.setHeroProgress(p),
    onReprise: (t) => scene.setReprise(t),
    reducedMotion,
    debugHeroProgress: debugP !== null ? parseFloat(debugP) || 0 : null,
  });

  window.addEventListener(
    "pagehide",
    () => {
      timeline.dispose();
      scene.dispose();
    },
    { once: true },
  );

  // pointer → hover scale on tools + gentle camera drift
  const setPointer = (clientX: number, clientY: number) => {
    scene.setPointer((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  };
  if (finePointer) {
    window.addEventListener("pointermove", (e) => setPointer(e.clientX, e.clientY), { passive: true });
  } else {
    window.addEventListener(
      "touchmove",
      (e) => {
        const t = e.touches[0];
        if (t) setPointer(t.clientX, t.clientY);
      },
      { passive: true },
    );
  }
};

if ("requestIdleCallback" in window) {
  requestIdleCallback(() => void start3D(), { timeout: 400 });
} else {
  setTimeout(() => void start3D(), 100);
}

// ---------------- DOM interactions ----------------
initNav();
initReveals();
initScrollSpy();
initSmoothAnchors(reducedMotion, motion.scrollTo);
initStats();
initFaq();
initCardTilt();
initEnterReveals();
initMagnetic();
initWaitlist();
