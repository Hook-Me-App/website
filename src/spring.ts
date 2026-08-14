// Damped harmonic oscillator — drives every animated value on the site.
// No animation libraries; springs only.

export interface SpringConfig {
  stiffness: number; // k — higher = snappier
  damping: number; // c — higher = less oscillation
  mass: number;
  precision: number;
}

const DEFAULTS: SpringConfig = { stiffness: 120, damping: 14, mass: 1, precision: 0.0005 };

export class Spring {
  value: number;
  target: number;
  velocity = 0;
  private readonly k: number;
  private readonly c: number;
  private readonly m: number;
  private readonly precision: number;

  constructor(initial = 0, config: Partial<SpringConfig> = {}) {
    const cfg = { ...DEFAULTS, ...config };
    this.value = initial;
    this.target = initial;
    this.k = cfg.stiffness;
    this.c = cfg.damping;
    this.m = cfg.mass;
    this.precision = cfg.precision;
  }

  get settled(): boolean {
    return Math.abs(this.value - this.target) < this.precision && Math.abs(this.velocity) < this.precision;
  }

  /** Advance the simulation. Call once per frame with dt in seconds. */
  update(dt: number): number {
    const step = Math.min(dt, 0.05); // clamp to avoid explosions after tab-switch
    const force = -this.k * (this.value - this.target) - this.c * this.velocity;
    this.velocity += (force / this.m) * step;
    this.value += this.velocity * step;
    if (this.settled) {
      this.value = this.target;
      this.velocity = 0;
    }
    return this.value;
  }

  set(target: number): void {
    this.target = target;
  }

  snap(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }
}

/** Animate a number toward a target with a spring; returns a cancel function. */
export function springTo(opts: {
  from?: number;
  to: number;
  config?: Partial<SpringConfig>;
  onUpdate: (v: number) => void;
  onDone?: () => void;
}): () => void {
  const spring = new Spring(opts.from ?? 0, opts.config);
  spring.set(opts.to);
  let raf = 0;
  let last = performance.now();
  const tick = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    opts.onUpdate(spring.update(dt));
    if (!spring.settled) {
      raf = requestAnimationFrame(tick);
    } else {
      opts.onUpdate(opts.to);
      opts.onDone?.();
    }
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/** Deterministic easeOutBack used in shaders and DOM choreography. */
export function easeOutBack(t: number, overshoot = 2.2): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
