// ============================================================
// ALL art-direction tunables live here. Tweak without reading
// scene code. (See docs/kimi-k3-prompt.md for the rationale.)
// ============================================================

export const COLORS = {
  paper: 0xfcf9f2,
  surfaceLow: 0xf6f3ec,
  indigo: 0x182442,
  indigoContainer: 0x2e3a59,
  terracotta: 0xfea181,
  terracottaDeep: 0x924a30,
  cream: 0xf6f3ec,
  steel: 0xd6dae2,
  charcoal: 0x343b48,
  white: 0xffffff,
} as const;

export type Tier = "A" | "B" | "C";

export interface TierSettings {
  dpr: number; // devicePixelRatio cap
  shadowMapSize: number; // key light shadow resolution (px)
  bloom: boolean; // UnrealBloomPass on/off
  motes: number; // ambient dust mote count
  detail: 0 | 1 | 2; // geometry segment reduction level
  renderScale: number; // final pixelRatio multiplier
}

export const TIERS: Record<Tier, TierSettings> = {
  A: { dpr: 2, shadowMapSize: 2048, bloom: true, motes: 12, detail: 0, renderScale: 1 },
  B: { dpr: 1.5, shadowMapSize: 1024, bloom: false, motes: 8, detail: 1, renderScale: 1 },
  C: { dpr: 1, shadowMapSize: 512, bloom: false, motes: 0, detail: 2, renderScale: 0.85 },
};

export const LIGHTING = {
  exposure: 1.1,
  // Compensation for ACES slightly darkening the paper background — keep the
  // canvas indistinguishable from the page background.
  backgroundIntensity: 1.12,
  hemi: { sky: 0xfff8ec, ground: 0xd9d2c4, intensity: 0.5 },
  key: { color: 0xffffff, intensity: 0.9, position: [8, 14, 9] as const, shadowRadius: 6 },
  rim: { color: 0xffd9c4, intensity: 0.4, position: [-10, 5, -8] as const },
  // PMREM environment "lightformers" — bright planes acting as studio softboxes.
  envBase: 0x141414,
  formers: [
    { w: 11, h: 11, color: 0xfff6ec, intensity: 6, pos: [0, 9, 5] }, // warm key softbox
    { w: 7, h: 7, color: 0xdfe8ff, intensity: 2.5, pos: [8, 2, 3] }, // cool fill
    { w: 9, h: 3.5, color: 0xffd9c4, intensity: 3, pos: [-7, 4, -7] }, // terracotta rim
    { w: 13, h: 13, color: 0xf2efe9, intensity: 1.2, pos: [0, -5, 4] }, // paper bounce
  ] as const,
  contactShadow: { y: -3.4, opacity: 0.14, radius: 45 },
} as const;

export const CAMERA = {
  fov: 42,
  near: 0.1,
  far: 200,
  start: { pos: [0, 5.6, 26] as const, look: [0, 1.8, 0] as const },
  end: { pos: [0, 3.2, 19] as const, look: [0, 2.8, 0] as const },
  parallaxX: 2.1, // pointer-follow amplitude (world units)
  parallaxY: 1.1,
  damp: 3.5, // parallax damping rate
  breathAmp: 0.12, // idle position breathing amplitude
  breathRate: 0.35,
} as const;

export const HERO = {
  trackVh: 320, // scroll track height — must match .hero-track in CSS
  spread: 1.35, // constellation radius multiplier at progress 1
  rotationDeg: 50, // constellation yaw at progress 1
  ringRadius: 7, // base tool orbit radius
  badgeAssemble: [0.55, 0.8] as const, // progress window: hexagon scales in
  checkDraw: [0.8, 0.95] as const, // progress window: checkmark draws
  shockwaveAt: 0.8, // ring shockwave triggers crossing this
  hoverScale: 1.16,
  layout: {
    desktopOffsetX: 5.8,
    desktopXScale: 0.72,
    desktopOffsetY: 0.3,
    mobileOffsetY: -2.8,
    mobileHeroScale: 0.42,
    mobileBadgeScale: 0.45,
    mobileAccentScale: 0.35,
  },
  // intro (load) choreography — seconds
  toolIntroAt: 0.25,
  toolIntroStagger: 0.13,
  toolIntroDur: 0.85,
  badgeIntroAt: 1.15,
  badgeIntroDur: 0.8,
} as const;

export type PageSectionName =
  | "stats"
  | "how"
  | "difference"
  | "categories"
  | "pros"
  | "safety"
  | "waitlist"
  | "faq"
  | "footer";

export type Vec3Tuple = readonly [number, number, number];

interface WorkshopToolTransform {
  position: Vec3Tuple;
  mobilePosition: Vec3Tuple;
  rotation: Vec3Tuple;
  scale: number;
}

/**
 * Tools settle into fixed stations anchored to the layout (How It Works borrows
 * four of them locally), then the footer pulls everything into one lockup.
 */
export const PAGE_3D = {
  toolOrder: ["hammer", "drill", "wrench", "hardhat", "saw", "screwdriver", "roller", "level"] as const,
  sectionSelectors: [
    ["stats", "#stats"],
    ["how", "#how-it-works"],
    ["difference", "#differentiator"],
    ["categories", "#categories"],
    ["pros", "#for-pros"],
    ["safety", "#safety"],
    ["waitlist", "#waitlist"],
    ["faq", "#faq"],
    ["footer", "#footer"],
  ] as const,
  heroExitLead: 0.08,
  transitionStart: 0.68, // hold each chapter before moving toward the next one
  laptopBreakpoint: 1500,
  // After the hero the camera settles into one calm framing; the stations are
  // DOM-anchored so they ride with their section at every viewport width.
  pageCamera: {
    desktop: [0, 0, 20] as Vec3Tuple,
    mobile: [0, 0.5, 26] as Vec3Tuple,
  },
  pageLook: {
    desktop: [0, 0, 0] as Vec3Tuple,
    mobile: [0, 0.5, 0] as Vec3Tuple,
  },
  tierScale: { wide: 0.9, laptop: 0.62, mobile: 0.55 },
  badgeAnchorScale: { wide: 0.58, laptop: 0.44, mobile: 0.4 },
  footerToolScale: { desktop: 0.9, mobile: 0.72 },
  stationAnchors: {
    stats: {
      selector: '[data-station-anchor="stats"]',
      offsets: {
        desktop: { hammer: [-170, 0], level: [-56, 6], drill: [56, 6], roller: [170, 0] },
        mobile: { hammer: [-152, 0], level: [-50, 4], drill: [50, 4], roller: [152, 0] },
      },
    },
    service: {
      selector: '[data-station-anchor="service"]',
      offsets: {
        desktop: { wrench: [0, -150], saw: [0, -50], screwdriver: [0, 50], hardhat: [0, 150] },
        mobile: { wrench: [-146, 0], saw: [-48, -8], screwdriver: [48, -8], hardhat: [146, 0] },
      },
    },
    safety: {
      selector: '[data-station-anchor="safety"]',
      offsets: { desktop: { hardhat: [0, 0] }, mobile: { hardhat: [0, 0] } },
    },
    difference: { selector: '[data-station-anchor="difference"]', offsets: {} },
    waitlist: { selector: '[data-station-anchor="waitlist"]', offsets: {} },
  },
  workshop: {
    // Footer lockup rails: the two rows the toolkit regathers into.
    tools: {
      hammer: { position: [-8, 3.8, 0.4], mobilePosition: [-3.4, 3.8, 0.2], rotation: [0.08, -0.45, -0.16], scale: 0.82 },
      level: { position: [-2.7, 3.95, 0.1], mobilePosition: [-1.15, 3.95, 0.1], rotation: [0.04, -0.25, 0.06], scale: 0.88 },
      drill: { position: [2.7, 3.8, 0.2], mobilePosition: [1.15, 3.8, 0.15], rotation: [0.04, 0.5, -0.08], scale: 0.8 },
      roller: { position: [8, 3.75, 0.1], mobilePosition: [3.4, 3.75, 0.1], rotation: [0.08, 0.32, 0.12], scale: 0.82 },
      wrench: { position: [-6, -4.6, -0.2], mobilePosition: [-3.4, -4.6, -0.2], rotation: [0.08, -0.3, 0.12], scale: 0.74 },
      saw: { position: [-2, -4.9, -0.35], mobilePosition: [-1.15, -4.9, -0.35], rotation: [0.15, -0.2, -0.12], scale: 0.72 },
      screwdriver: { position: [2, -4.9, -0.3], mobilePosition: [1.15, -4.9, -0.3], rotation: [0.08, 0.42, 0.1], scale: 0.72 },
      hardhat: { position: [7.5, -4.6, -0.15], mobilePosition: [3.4, -4.6, -0.15], rotation: [0.06, 0.5, 0], scale: 0.86 },
    } as Record<string, WorkshopToolTransform>,
  },
  howAssignments: { hammer: 0, level: 1, drill: 2, roller: 3 } as const,
  howOrder: ["hammer", "level", "drill", "roller"] as const,
  dockOffsetPx: { desktop: -78, mobile: -68 },
  howBadgeOffsetPx: { desktop: -72, mobile: -62 },
  howEnterFromPrevious: 0.62,
  howLeaveTowardNext: 0.42,
  howFocusScale: 0.1,
  howDockScale: { desktop: 0.95, mobile: 1.05 },
  howBadgeScale: { desktop: 0.3, mobile: 0.26 },
  finalBadge: {
    desktop: [0.86, 0.72, 1.15, 0.8] as const,
    mobile: [0.8, 0.62, 0.8, 0.44] as const,
  },
  footerBadge: {
    desktop: [0.5, 0.54, 1.15, 0.68] as const,
    mobile: [0.5, 0.62, 0.8, 0.44] as const,
  },
} as const;

export const MOTION = {
  scrubSmoothing: 0.8, // ScrollTrigger scrub catch-up seconds
  lenisDuration: 1.15,
  hoverSpring: { stiffness: 220, damping: 17 },
  copyFadeEnd: 0.45, // progress where hero copy is fully gone
  copyBlur: 8, // px of blur at handoff
} as const;

export const POST = {
  // Threshold 1.0 is deliberate: the near-white paper background must not bloom.
  bloom: { strength: 0.3, radius: 0.6, threshold: 1.0 },
  grain: 0.03,
  vignette: 0, // the canvas and the paper page must share one seamless void
  msaaSamples: 4,
} as const;

export const ADAPTIVE = {
  fpsFloor: 45, // below this we consider stepping down
  fpsWindow: 2, // seconds below floor before a step down
} as const;
