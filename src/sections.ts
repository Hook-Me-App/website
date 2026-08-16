// DOM interactions: nav, stats count-up, FAQ accordion, card tilt, magnetic
// buttons, and enter-reveals. Spring-driven, reduced-motion aware.
import { Spring, springTo } from "./spring";

const finePointer = window.matchMedia("(pointer: fine)").matches;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fixed nav: glass state on scroll + mobile overlay menu. */
export function initNav(): void {
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("nav-toggle");
  const menu = document.getElementById("mobile-menu");
  if (!nav) return;

  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    menu.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("a")) {
        document.body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }
}

/** Stats: spring count-up when scrolled into view. */
export function initStats(): void {
  const stats = [...document.querySelectorAll<HTMLElement>("[data-count]")];
  if (!stats.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        const target = Number(el.dataset.count ?? "0");
        const prefix = el.dataset.prefix ?? "";
        const suffix = el.dataset.suffix ?? "";
        if (reducedMotion || target === 0) {
          el.textContent = `${prefix}${target}${suffix}`;
          continue;
        }
        springTo({
          from: 0,
          to: target,
          config: { stiffness: 60, damping: 14 },
          onUpdate: (v) => {
            el.textContent = `${prefix}${Math.round(v)}${suffix}`;
          },
        });
      }
    },
    { threshold: 0.6 },
  );
  stats.forEach((s) => io.observe(s));
}

/** FAQ accordion: single-open, spring-height animation, fully accessible. */
export function initFaq(): void {
  const items = [...document.querySelectorAll<HTMLElement>(".faq-item")];
  for (const item of items) {
    const btn = item.querySelector<HTMLButtonElement>(".faq-q");
    const panel = item.querySelector<HTMLElement>(".faq-a");
    if (!btn || !panel) continue;

    btn.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      // close others
      for (const other of items) {
        if (other !== item && other.classList.contains("open")) setFaqState(other, false);
      }
      setFaqState(item, !isOpen);
    });
  }

  function setFaqState(item: HTMLElement, open: boolean): void {
    const btn = item.querySelector<HTMLButtonElement>(".faq-q")!;
    const panel = item.querySelector<HTMLElement>(".faq-a")!;
    item.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    if (reducedMotion) {
      panel.style.height = open ? "auto" : "0px";
      return;
    }
    if (open) {
      const target = panel.scrollHeight;
      springTo({
        from: panel.offsetHeight,
        to: target,
        config: { stiffness: 210, damping: 24 },
        onUpdate: (v) => (panel.style.height = `${v}px`),
        onDone: () => (panel.style.height = "auto"),
      });
    } else {
      const from = panel.offsetHeight;
      springTo({
        from,
        to: 0,
        config: { stiffness: 260, damping: 28 },
        onUpdate: (v) => (panel.style.height = `${v}px`),
      });
    }
  }
}

/** The indigo contrast card leans toward the cursor — a held-object feel. */
export function initCardTilt(): void {
  if (!finePointer || reducedMotion) return;
  const card = document.querySelector<HTMLElement>(".card-hero-card");
  if (!card) return;
  const MAX_DEG = 3;
  document.addEventListener("pointermove", (e) => {
    const rect = card.getBoundingClientRect();
    const inside =
      e.clientX > rect.left - 80 && e.clientX < rect.right + 80 &&
      e.clientY > rect.top - 80 && e.clientY < rect.bottom + 80;
    if (!inside) {
      card.style.transform = "";
      return;
    }
    const px = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const py = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    card.style.transform =
      `perspective(900px) rotateX(${(-py * MAX_DEG).toFixed(2)}deg) rotateY(${(px * MAX_DEG).toFixed(2)}deg)`;
  });
  document.addEventListener("pointerleave", () => (card.style.transform = ""));
}

/** Footer wordmark + seal caption: reveal when they enter the viewport. */
export function initEnterReveals(): void {
  const targets = document.querySelectorAll<HTMLElement>(".footer-wordmark, .seal-caption");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("in"));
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
    { threshold: 0.3 },
  );
  targets.forEach((el) => io.observe(el));
}

/** Magnetic buttons: CTAs gently pull toward the cursor, spring back on leave. */
export function initMagnetic(): void {
  if (!finePointer || reducedMotion) return;
  const RADIUS = 72;
  const MAX_PULL = 7;
  for (const el of document.querySelectorAll<HTMLElement>("[data-magnetic]")) {
    const sx = new Spring(0, { stiffness: 180, damping: 15 });
    const sy = new Spring(0, { stiffness: 180, damping: 15 });
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const x = sx.update(dt);
      const y = sy.update(dt);
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      if (!sx.settled || !sy.settled) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    document.addEventListener("pointermove", (e) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < RADIUS) {
        const pull = (1 - dist / RADIUS) * MAX_PULL;
        sx.set((dx / (dist || 1)) * pull);
        sy.set((dy / (dist || 1)) * pull);
      } else {
        sx.set(0);
        sy.set(0);
      }
      kick();
    });
  }
}
