// One shared scroll playhead for the hero and the complete page-level 3D story.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION } from "../constants";
import { clamp01 } from "../spring";

gsap.registerPlugin(ScrollTrigger);

export interface ChoreographyTimelineOptions {
  track: HTMLElement;
  heroContent: HTMLElement;
  scrollHint: HTMLElement | null;
  onHeroProgress: (p: number) => void;
  onPageProgress: (p: number) => void;
  onRefresh: () => void;
  reducedMotion: boolean;
  /** Debug: freeze hero (?p=.8) or the full page (?page=.6). */
  debugHeroProgress: number | null;
  debugPageProgress: number | null;
}

export interface ChoreographyTimelineHandle {
  dispose: () => void;
}

function maxScroll(): number {
  return Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
}

function setDebugCopy(heroContent: HTMLElement, scrollHint: HTMLElement | null, p: number): void {
  const fade01 = clamp01(p / MOTION.copyFadeEnd);
  const fade = 1 - fade01;
  heroContent.style.opacity = String(fade);
  heroContent.style.transform = `translateY(${(-fade01 * 60).toFixed(1)}px)`;
  heroContent.style.filter = `blur(${(fade01 * MOTION.copyBlur).toFixed(1)}px)`;
  heroContent.style.visibility = fade <= 0 ? "hidden" : "";
  heroContent.style.pointerEvents = fade <= 0 ? "none" : "";
  if (scrollHint) scrollHint.style.opacity = String(clamp01(1 - p * 6));
}

export function initChoreographyTimeline(opts: ChoreographyTimelineOptions): ChoreographyTimelineHandle {
  const {
    track,
    heroContent,
    scrollHint,
    onHeroProgress,
    onPageProgress,
    onRefresh,
    reducedMotion,
    debugHeroProgress,
    debugPageProgress,
  } = opts;

  if (debugHeroProgress !== null || debugPageProgress !== null) {
    const heroP = clamp01(debugHeroProgress ?? 1);
    onHeroProgress(heroP);
    onPageProgress(clamp01(debugPageProgress ?? 0));
    setDebugCopy(heroContent, scrollHint, heroP);
    onRefresh();
    return { dispose() {} };
  }

  if (reducedMotion) {
    onHeroProgress(0);
    const update = () => onPageProgress(clamp01(window.scrollY / maxScroll()));
    let disposed = false;
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.fonts.ready.then(() => !disposed && onRefresh()).catch(() => undefined);
    return {
      dispose() {
        disposed = true;
        window.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
      },
    };
  }

  const heroProxy = { value: 0 };
  const heroTl = gsap.timeline({
    scrollTrigger: {
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: MOTION.scrubSmoothing,
      invalidateOnRefresh: true,
    },
  });
  heroTl.to(heroProxy, { value: 1, duration: 1, ease: "none" }, 0);
  heroTl.eventCallback("onUpdate", () => onHeroProgress(heroProxy.value));
  heroTl.to(
    heroContent,
    {
      autoAlpha: 0,
      y: -60,
      filter: `blur(${MOTION.copyBlur}px)`,
      duration: MOTION.copyFadeEnd,
      ease: "none",
    },
    0,
  );
  if (scrollHint) heroTl.to(scrollHint, { autoAlpha: 0, duration: 0.12, ease: "none" }, 0);

  const pageProxy = { value: clamp01(window.scrollY / maxScroll()) };
  const pageTl = gsap.timeline({
    scrollTrigger: {
      trigger: document.documentElement,
      start: "top top",
      end: () => ScrollTrigger.maxScroll(window),
      scrub: MOTION.scrubSmoothing,
      invalidateOnRefresh: true,
    },
  });
  pageTl.to(pageProxy, { value: 1, duration: 1, ease: "none" }, 0);
  pageTl.eventCallback("onUpdate", () => onPageProgress(pageProxy.value));

  let disposed = false;
  ScrollTrigger.addEventListener("refresh", onRefresh);
  document.fonts.ready
    .then(() => {
      if (disposed) return;
      onRefresh();
      ScrollTrigger.refresh();
    })
    .catch(() => undefined);

  return {
    dispose() {
      disposed = true;
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      heroTl.scrollTrigger?.kill();
      pageTl.scrollTrigger?.kill();
      heroTl.kill();
      pageTl.kill();
    },
  };
}
