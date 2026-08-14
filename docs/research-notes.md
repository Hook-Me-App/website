# Research Notes — What Makes 3D Hero Sites Rock (June–Aug 2026 sources)

Companion to `kimi-k3-prompt.md` (v2). These are the findings that shaped the rebuild
spec. Collected via web research across Awwwards case studies, production case studies
from studios, and Three.js engineering guides.

## 1. What award winners do (and what loses)

- **Restraint.** Winners commit to ONE strong visual concept; "one object rendered with
  real weight and inertia" beats busy scenes (Oryzo, Hubtown). Generic particle
  backgrounds and copy-paste templates actively lose points.
- **Scroll as narrative.** Most SOTD winners are scrollytelling sites: pinned sections,
  scrubbed timelines, "one continuous shot" feel. Sections are beats (entrance, hold,
  exit).
- **The standard stack is Lenis + GSAP ScrollTrigger.** Every case study (San Rita,
  Trionn, Cartier, Shopify Editions, the Codrops scroll-driven portfolio) uses it. The
  correct integration (lenis.on('scroll', ScrollTrigger.update) + gsap.ticker +
  lagSmoothing(0)) is documented — the naive version freezes scrub animations.
- **Technical craft is a judging criterion.** Awwwards: Design 40%, Usability 30%,
  Creativity 20%, Content 10%. Core Web Vitals, 60fps on mid-range, and mobile-first
  testing are part of the score. Lighthouse 90+ is visible in winners.
- **Accessibility is now table stakes**: prefers-reduced-motion, keyboard nav, contrast.
- **The invisible engineering earns awards**: DPR caps, device-tier detection with
  lighter mobile scenes, render-only-when-visible, adaptive quality (San Rita drops
  shadow resolution when fps drops), pre-warming scenes before they're seen.
- **Judges recognize AI-generated layouts instantly** — custom interaction patterns are
  the differentiator, and specificity of the brief is what gets you there.
- Sources: svilenkovic.com/3d/awwwards-2026-3d · utsubo.com/blog/award-winning-website-design-guide ·
  hontran.dev/blog/webgl-website-examples · awwwards.com (GQ×Audemars Piguet, San Rita,
  Where Worlds Take Shape) · tympanus.net/codrops (Trionn architecture, scroll-driven
  portfolio).

## 2. Why 3D scenes look cheap — and the fixes

- **Lighting/environment is the #1 lever.** Default `RoomEnvironment` + standard
  materials = "plastic-looking CGI fare". The fix: build a custom env scene of bright
  emissive "lightformer" planes (simulated softboxes) and render it through PMREM —
  "pro-looking scenes with the smallest imaginable effort", and it's cheap at runtime.
- **Color management is non-negotiable**: sRGB output color space, ACESFilmic tone
  mapping, HDR env for dynamic range. Without tone mapping, highlights clip and the scene
  looks flat/overexposed.
- **Rounded geometry + clearcoat.** Sharp BoxGeometry edges catch light badly; rounded
  boxes + MeshPhysicalMaterial clearcoat (lacquer layer) is the "product render" look.
  Anisotropy adds brushed-metal realism on steel.
- **Env maps are the fastest realism bargain** — IBL replaces dozens of lights;
  PMREM pre-blurs per roughness. 2K env is enough for lighting-only.
- **Fake the expensive stuff**: real GI/SSAO/soft shadows aren't cheap — use contact
  shadows, baked-style gradients, and shadow radius instead.
- **Post finishes the image**: bloom (low threshold, catches only highlights), film
  grain + vignette (San Rita's "tactile paper" was literally grain injected into
  materials). Grain is cheap — one fullscreen quad.
- **Idle life**: scenes must be alive without input — bob, rotation, dust, camera
  breathing. Flat idle reads as a screenshot, not a site.
- Sources: three.js docs (color management, materials) · ramijames.com PBR & envmap
  guides · discourse.threejs.org "Live envmaps and getting realistic studio lighting
  almost for free" · threejsdemos.com clearcoat/anisotropy lab · Codrops glass/plastic
  tutorial · crazygl.com/product-turntable-studio (three-point softbox reference).

## 3. Performance on mobile (the checklist)

- Cap DPR (2 desktop / 1.5 / 1 mobile tiers); retina 3× murders frame rate.
- Reuse geometries/materials; target < 40 draw calls; no per-frame allocations; no
  layout reads in the loop.
- Lazy-init WebGL after first paint (LCP); pause loop off-screen + hidden tab;
  dispose on context loss.
- Device-tier detection (hardwareConcurrency / deviceMemory / UA) → lighter scene,
  lower shadow res, no bloom.
- Adaptive quality: rolling fps average → step down shadow res → bloom off → render
  scale. Never step back up (no thrash).
- KTX2/Basis + Draco for texture/geometry assets when used (this site: no external
  assets, so it's about the loop, not loading).
- Lenis is capped at 60fps Safari / 30fps low-power mode; disable for
  prefers-reduced-motion; syncTouch is unstable iOS < 16.
- Sources: hontran.dev (three.js performance guide) · simplified.media webgl guide ·
  intelligentgraphicandcode.com 60fps patterns · abratabia.com threejs performance ·
  lenis github + tutorials · jrvsystems.app (Lenis+ScrollTrigger freeze fix).

## 4. Prompt engineering takeaways

- Output quality tracks brief quality ~1:1 — thin briefs produce template-looking
  output. Required elements: role, product context, exact design tokens, hard
  constraints, technique specs with numbers, do/don't lists, acceptance criteria, file
  structure, output format.
- Give the model a "why" (research summary) so it makes consistent judgment calls
  instead of pattern-matching.
- Sources: 10web.io, playcode.io, techradar.com prompt guides.
