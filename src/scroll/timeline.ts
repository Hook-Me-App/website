// Hero scroll playhead: one scrubbed timeline driving the tableau → seal
// narrative. The rest of the page has no WebGL choreography.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION } from "../constants";
import { clamp01 } from "../spring";

gsap.registerPlugin(ScrollTrigger);

export interface ChoreographyTimelineOptions {
  track: HTMLElement;
  heroContent: HTMLElement;
  scrollHint: HTMLElement | null;
  finale: HTMLElement | null;
  waitlist: HTMLElement | null;
  onHeroProgress: (p: number) => void;
  onReprise: (t: number) => void;
  reducedMotion: boolean;
  /** Debug: freeze the hero at a given progress (?p=.8). */
  debugHeroProgress: number | null;
}

export interface ChoreographyTimelineHandle {
  dispose: () => void;
}

function setDebugCopy(heroContent: HTMLElement, scrollHint: HTMLElement | null, p: number): void {
  const fade01 = clamp01((p - MOTION.copyFadeStart) / (MOTION.copyFadeEnd - MOTION.copyFadeStart));
  const fade = 1 - fade01 * fade01;
  heroContent.style.opacity = String(fade);
  heroContent.style.transform = `translateY(${(-fade01 * 48).toFixed(1)}px)`;
  heroContent.style.filter = `blur(${(fade01 * MOTION.copyBlur).toFixed(1)}px)`;
  heroContent.style.visibility = fade <= 0 ? "hidden" : "";
  heroContent.style.pointerEvents = fade <= 0 ? "none" : "";
  if (scrollHint) scrollHint.style.opacity = String(clamp01(1 - p * 6));
}

export function initChoreographyTimeline(opts: ChoreographyTimelineOptions): ChoreographyTimelineHandle {
  const { track, heroContent, scrollHint, finale, waitlist, onHeroProgress, onReprise, reducedMotion, debugHeroProgress } = opts;

  if (debugHeroProgress !== null) {
    const heroP = clamp01(debugHeroProgress);
    onHeroProgress(heroP);
    onReprise(0);
    setDebugCopy(heroContent, scrollHint, heroP);
    if (finale) {
      const show = heroP >= 0.55;
      finale.style.opacity = show ? "1" : "0";
      finale.classList.toggle("show", show);
    }
    return { dispose() {} };
  }

  if (reducedMotion) {
    onHeroProgress(0);
    onReprise(0);
    return { dispose() {} };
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
      y: -48,
      filter: `blur(${MOTION.copyBlur}px)`,
      duration: MOTION.copyFadeEnd,
      ease: "power2.in",
    },
    0,
  );
  if (scrollHint) heroTl.to(scrollHint, { autoAlpha: 0, duration: 0.12, ease: "none" }, 0);

  // The finale lockup: as the seal lands and the check draws, the wordmark
  // resolves from blur on the left half — cinema end-card.
  if (finale) {
    finale.classList.add("show");
    heroTl.fromTo(
      finale,
      { autoAlpha: 0, y: 34, filter: "blur(14px)" },
      { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.3, ease: "power2.out" },
      0.58,
    );
  }

  // Seal reprise: as the waitlist section rises into view, the founding-
  // neighbor badge scales in docked beside the form.
  let repriseTl: gsap.core.Tween | null = null;
  if (waitlist) {
    const repriseProxy = { value: 0 };
    repriseTl = gsap.to(repriseProxy, {
      value: 1,
      ease: "none",
      scrollTrigger: {
        trigger: waitlist,
        start: "top 80%",
        end: "top 30%",
        scrub: MOTION.scrubSmoothing,
        invalidateOnRefresh: true,
      },
      onUpdate: () => onReprise(repriseProxy.value),
    });
  }

  return {
    dispose() {
      heroTl.scrollTrigger?.kill();
      heroTl.kill();
      repriseTl?.scrollTrigger?.kill();
      repriseTl?.kill();
    },
  };
}
