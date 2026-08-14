// HookMeApp marketing site — bootstrap.
import "@fontsource-variable/plus-jakarta-sans";
import "lenis/dist/lenis.css";
import "./style.css";

import type { Tier } from "./constants";
import type { SceneAnchors, SceneHandle } from "./three/scene";
import { initMotion } from "./motion";
import { initChoreographyTimeline } from "./scroll/timeline";
import { initReveals, initScrollSpy, initSmoothAnchors } from "./scroll";
import { initNav, initStats, initFaq, initSpotlight, initMagnetic } from "./sections";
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

  const sectionElements = {
    stats: document.getElementById("stats"),
    how: document.getElementById("how-it-works"),
    difference: document.getElementById("differentiator"),
    categories: document.getElementById("categories"),
    pros: document.getElementById("for-pros"),
    safety: document.getElementById("safety"),
    waitlist: document.getElementById("waitlist"),
    faq: document.getElementById("faq"),
    footer: document.getElementById("footer"),
  };
  if (Object.values(sectionElements).some((el) => !el)) return;

  const stepDocks: Record<string, HTMLElement> = {};
  document.querySelectorAll<HTMLElement>("[data-tool-dock]").forEach((el) => {
    const name = el.dataset.toolDock;
    if (name) stepDocks[name] = el;
  });
  const stations: Record<string, HTMLElement> = {};
  document.querySelectorAll<HTMLElement>("[data-station-anchor]").forEach((el) => {
    const name = el.dataset.stationAnchor;
    if (name) stations[name] = el;
  });
  const anchors: SceneAnchors = {
    heroTrack: track,
    sections: sectionElements as SceneAnchors["sections"],
    stepDocks,
    stations,
  };

  let scene: SceneHandle | null = null;
  try {
    const mod = await import("./three/scene"); // code-split: three.js loads after first paint
    scene = mod.initScene(canvas, { reducedMotion, tier: detectTier(), anchors });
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
  const debugPage = params.get("page");
  if (debugP !== null || debugPage !== null) document.documentElement.classList.add("instant");

  const timeline = initChoreographyTimeline({
    track,
    heroContent,
    scrollHint,
    onHeroProgress: (p) => scene.setHeroProgress(p),
    onPageProgress: (p) => scene.setPageProgress(p),
    onRefresh: () => scene.refreshLayout(),
    reducedMotion,
    debugHeroProgress: debugP !== null ? parseFloat(debugP) || 0 : null,
    debugPageProgress: debugPage !== null ? parseFloat(debugPage) || 0 : null,
  });

  window.addEventListener(
    "pagehide",
    () => {
      timeline.dispose();
      scene.dispose();
    },
    { once: true },
  );

  // pointer → world hover (proximity scale on tools) + camera parallax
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
initSpotlight();
initMagnetic();
initWaitlist();
