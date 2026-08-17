// ============================================================
// All art-direction tunables for the hero tableau live here.
// One concept: "The Workshop, photographed" — a small cast of
// soft-lacquer tools, art-directed like a product shoot, on warm
// paper. Restraint everywhere else.
// ============================================================

export const COLORS = {
  paper: 0xfcf9f2,
  indigo: 0x182442,
  indigoContainer: 0x2e3a59,
  terracotta: 0xfea181,
  terracottaDeep: 0x924a30,
  cream: 0xf6f3ec,
  steel: 0xdfe3ea,
  charcoal: 0x343b48,
  white: 0xffffff,
} as const;

export type Tier = "A" | "B" | "C";

export interface TierSettings {
  dpr: number; // devicePixelRatio cap
  shadowMapSize: number; // key light shadow resolution (px)
  detail: 0 | 1 | 2; // geometry segment reduction level
  renderScale: number; // final pixelRatio multiplier
}

export const TIERS: Record<Tier, TierSettings> = {
  A: { dpr: 2, shadowMapSize: 2048, detail: 0, renderScale: 1 },
  B: { dpr: 1.5, shadowMapSize: 1024, detail: 1, renderScale: 1 },
  C: { dpr: 1.25, shadowMapSize: 768, detail: 2, renderScale: 0.9 },
};

export const LIGHTING = {
  exposure: 1.12,
  hemi: { sky: 0xfff8ec, ground: 0xd9d2c4, intensity: 0.55 },
  key: { color: 0xffffff, intensity: 1.0, position: [7, 13, 8] as const, shadowRadius: 7 },
  rim: { color: 0xffd9c4, intensity: 0.45, position: [-9, 5, -7] as const },
  // PMREM "lightformer" studio — bright planes as softboxes. Metals only look
  // like metal if they have bright things to reflect: the top box is the main
  // highlight source, the front fill lifts faces toward the camera.
  envBase: 0x2b2b33,
  formers: [
    { w: 13, h: 9, color: 0xfff6ec, intensity: 8, pos: [1, 10, 4] }, // big warm key softbox
    { w: 10, h: 12, color: 0xf4f1ea, intensity: 3.2, pos: [0, 2, 12] }, // front white fill (behind camera)
    { w: 6, h: 6, color: 0xdfe8ff, intensity: 2.8, pos: [9, 1, 2] }, // cool side fill
    { w: 8, h: 3.5, color: 0xffd9c4, intensity: 3, pos: [-8, 4, -6] }, // terracotta rim
    { w: 13, h: 13, color: 0xf2efe9, intensity: 1.4, pos: [0, -5, 4] }, // paper bounce from below
  ] as const,
  contactShadow: { y: -3.55, opacity: 0.5, radius: 6.5 },
} as const;

export const CAMERA = {
  fov: 37,
  near: 0.1,
  far: 200,
  start: { pos: [0, 2.4, 14.5] as const, look: [0.9, 0.9, 0] as const },
  end: { pos: [0, 1.9, 11.5] as const, look: [0.35, 0.8, 0] as const },
  parallaxX: 0.85, // pointer-follow amplitude (world units) — a drift, not a swing
  parallaxY: 0.45,
  damp: 3,
  breathAmp: 0.07,
  breathRate: 0.3,
} as const;

export const HERO = {
  trackVh: 300, // must match .hero-track in CSS
  // Where each tool lives in the opening tableau (world units), tuned in the
  // screenshot loop. Desktop composition sits right-of-center; the copy owns
  // the left half.
  cast: {
    // Opening tableau, laid out like a still-life: each tool gets breathing
    // room on its own line of the right half; silhouettes never overlap.
    // z stagger (2.2 → -2.2) builds foreground→background depth.
    hammer: { pos: [5.3, -1.6, 2.2], rot: [-0.12, 0.5, -0.55], scale: 1.5, bob: 0.9, phase: 0.0 },
    drill: { pos: [2.75, 2.3, 0.6], rot: [0.06, -0.35, 0.28], scale: 1.1, bob: 0.7, phase: 1.7 },
    level: { pos: [4.6, -3.55, -0.4], rot: [0.1, 0.15, 0.04], scale: 1.0, bob: 0.55, phase: 3.1 },
    screwdriver: { pos: [7.1, 0.4, -1.6], rot: [0.05, 0.3, 0.12], scale: 0.95, bob: 0.8, phase: 4.2 },
    hardhat: { pos: [3.8, 4.0, -2.2], rot: [0.14, -0.5, 0], scale: 1.0, bob: 0.6, phase: 5.3 },
  } as Record<string, { pos: readonly number[]; rot: readonly number[]; scale: number; bob: number; phase: number }>,
  // Where each tool drifts as the seal takes the stage (scroll p 0.3→0.75).
  part: {
    hammer: { pos: [7.4, -2.6, -1.5], rot: [-0.1, 0.8, -0.85], scale: 1.15 },
    drill: { pos: [1.2, 3.4, -2.5], rot: [0.05, -0.5, 0.45], scale: 0.9 },
    level: { pos: [1.7, -3.6, -3], rot: [0.08, 0.2, -0.1], scale: 0.85 },
    screwdriver: { pos: [8.2, 1.6, -3], rot: [0.04, 0.4, -0.15], scale: 0.75 },
    hardhat: { pos: [8.6, 3.6, -4], rot: [0.12, -0.7, 0], scale: 0.85 },
  } as Record<string, { pos: readonly number[]; rot: readonly number[]; scale: number }>,
  castMobile: {
    // Mobile portrait window is shifted right by the camera's look-at
    // (x=0.9): usable world x is ~[-1.4, 3.3] at tool depth. Copy owns the
    // top 60% of the screen; tools scatter down the freed bottom third,
    // screwdriver kissing the right edge for depth.
    hammer: { pos: [1.7, -2.75, 0.4], rot: [-0.1, 0.5, -0.5], scale: 0.92, bob: 0.7, phase: 0.0 },
    drill: { pos: [-0.7, -1.25, -0.6], rot: [0.05, -0.3, 0.3], scale: 0.7, bob: 0.6, phase: 1.9 },
    screwdriver: { pos: [2.6, -2.15, -1.4], rot: [0.04, 0.3, 0.1], scale: 0.58, bob: 0.8, phase: 3.6 },
    hardhat: { pos: [-1.05, -3.1, -2.0], rot: [0.12, -0.5, 0], scale: 0.7, bob: 0.5, phase: 5.0 },
  } as Record<string, { pos: readonly number[]; rot: readonly number[]; scale: number; bob: number; phase: number }>,
  partMobile: {
    hammer: { pos: [3.4, -4.6, -2], rot: [-0.08, 0.8, -0.8], scale: 0.7 },
    drill: { pos: [-3.2, -3.9, -2.5], rot: [0.04, -0.5, 0.4], scale: 0.55 },
    screwdriver: { pos: [3.8, -3.2, -3], rot: [0.03, 0.4, -0.1], scale: 0.5 },
    hardhat: { pos: [-3.8, -5.2, -3.5], rot: [0.1, -0.7, 0], scale: 0.6 },
  } as Record<string, { pos: readonly number[]; rot: readonly number[]; scale: number }>,
  // Scroll beats (hero progress): copy holds, tableau parts, seal arrives,
  // check draws, light sweep. One narrative, four beats.
  partStart: 0.28,
  partEnd: 0.72,
  sealStart: 0.34,
  sealEnd: 0.66,
  checkDraw: [0.62, 0.8] as const, // stamp window: emblem strikes onto the coin
  sweepAt: 0.86,
  fadeOutStart: 0.93, // tableau fully gone just before the track releases
  // The finale wordmark is DOM typography (see .hero-finale) — type stays
  // crisp; WebGL stays physical.
  // Load intro (seconds): tools settle in with a soft rise, seal waits for scroll.
  toolIntroAt: 0.2,
  toolIntroStagger: 0.11,
  toolIntroDur: 1.0,
  hoverScale: 1.1,
} as const;

export const SEAL = {
  // The seal is the finale hero: it lands center, larger than any tool.
  position: [1.9, 0.55, 1.5] as const, // desktop landing spot (copy has faded)
  positionMobile: [0, -1.32, 1.2] as const, // below the centered wordmark
  scale: 1.35,
  scaleMobile: 0.95,
  idleSpin: 0.05, // rad amplitude of the slow idle sway
  // reprise: the seal returns docked beside the waitlist form (the
  // founding-neighbor badge the copy promises)
  reprise: {
    scale: { desktop: 0.78, mobile: 0.5 },
    z: 2.0,
    dockOffsetPx: { desktop: [0, -10], mobile: [0, -6] } as Record<string, readonly [number, number]>,
    spin: 0.12, // slow continuous presentation spin
  },
} as const;

export const MOTION = {
  scrubSmoothing: 0.8,
  lenisDuration: 1.15,
  hoverSpring: { stiffness: 200, damping: 18 },
  copyFadeStart: 0.05,
  copyFadeEnd: 0.55, // hero progress where hero copy is fully gone
  copyBlur: 6,
  revealEase: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

export const POST = {
  grain: 0.022,
  vignette: 0,
  msaaSamples: 4,
} as const;

export const ADAPTIVE = {
  fpsFloor: 45,
  fpsWindow: 2,
} as const;
