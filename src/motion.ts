// Lenis smooth scroll + GSAP ScrollTrigger integration.
// The known-good wiring: Lenis driven from gsap.ticker, lag smoothing off.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { MOTION } from "./constants";

gsap.registerPlugin(ScrollTrigger);

export interface MotionHandle {
  lenis: Lenis | null;
  scrollTo: (target: string) => void;
}

export function initMotion(reducedMotion: boolean): MotionHandle {
  if (reducedMotion) {
    return {
      lenis: null,
      scrollTo: (target) => document.querySelector(target)?.scrollIntoView({ block: "start" }),
    };
  }

  const lenis = new Lenis({ duration: MOTION.lenisDuration });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  return {
    lenis,
    scrollTo: (target) => lenis.scrollTo(target, { offset: -56 }),
  };
}
