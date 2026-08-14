// Scroll utilities: hero track progress, reveal-on-scroll, scroll-spy, smooth anchors.
import { clamp01 } from "./spring";

/** Progress (0..1) of scrolling through a tall track element containing a sticky child. */
export function trackProgress(track: HTMLElement): number {
  const rect = track.getBoundingClientRect();
  const scrollable = rect.height - window.innerHeight;
  if (scrollable <= 0) return 0;
  return clamp01(-rect.top / scrollable);
}

/** Observe .reveal elements and add .in once visible (one-shot). Stagger via --i. */
export function initReveals(): void {
  const els = document.querySelectorAll<HTMLElement>(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add("in");
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15, rootMargin: "0px 0px -48px 0px" },
  );
  els.forEach((el) => io.observe(el));
}

/** Scroll-spy: highlight the nav link matching the section in view. */
export function initScrollSpy(): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav-links a[href^="#"]')];
  const byId = new Map<string, HTMLAnchorElement>();
  for (const link of links) byId.set(link.getAttribute("href")!.slice(1), link);
  const sections = [...byId.keys()]
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach((l) => l.classList.remove("active"));
          byId.get(entry.target.id)?.classList.add("active");
        }
      }
    },
    { rootMargin: "-40% 0px -55% 0px" },
  );
  sections.forEach((s) => io.observe(s));
}

/** Smooth anchor scrolling — routed through Lenis when available. */
export function initSmoothAnchors(reducedMotion: boolean, scrollTo?: (target: string) => void): void {
  document.addEventListener("click", (ev) => {
    const anchor = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    const id = anchor.getAttribute("href")!;
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    ev.preventDefault();
    if (scrollTo && !reducedMotion) {
      scrollTo(id);
    } else {
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
    history.replaceState(null, "", id);
  });
}
