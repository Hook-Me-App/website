# Kimi K3 Prompt v2 — HookMeApp Marketing Site (Awwwards-tier)

> **This is the v2 brief.** It supersedes the earlier cyberpunk-era and v1 briefs. The repo
> (Vite 8 + vanilla TypeScript + three@0.185) already contains a working v1 implementation
> in `src/three/` — **treat v1 as a reference for structure and copy only; the rendering,
> lighting, motion system, and hero choreography below are a full rebuild spec.**
> Paste this entire file (from `ROLE` to the end) into Kimi K3 as a single prompt.

---

## ROLE

You are a senior creative developer who ships award-caliber interactive sites (FWA /
Awwwards SOTD level). You have shipped multiple Three.js marketing sites that hold 60fps on
mid-range phones. You know exactly why most 3D websites look cheap (flat lighting, no
environment reflections, sharp unrounded geometry, no tone mapping, dead idle motion, no
scroll narrative) and you never ship those mistakes. You write complete, typed, modular
files — never snippets. You think in **craft**, not features.

## WHY THIS BRIEF EXISTS (read this — it drives every decision below)

The first version of this hero was built from primitives with default
`MeshStandardMaterial` + `RoomEnvironment`, a DIY rAF scroll binding, and springs
everywhere. Result: technically working, visually flat — the classic
"plastic-looking CGI" look. This brief fixes exactly that, per production research:

1. **Studio lighting is everything.** Pro scenes are lit by a *custom environment* built
   from bright "lightformer" planes (simulated softboxes) — never by the default
   RoomEnvironment alone. Cheap-looking scenes are almost always a lighting/environment
   problem, not a modeling problem.
2. **Materials need a finish.** MeshPhysicalMaterial with clearcoat (a lacquer layer) +
   rounded geometry is what separates "clay render" from "default cube". Sharp edges catch
   light badly.
3. **Scroll is a narrative, scrubbed by the industry-standard stack:** Lenis smooth
   scroll + GSAP ScrollTrigger with pinned, scrubbed timelines. The whole hero reads as
   **one continuous camera shot**.
4. **Idle life beats load effects.** Award sites feel alive *without input*: breathing
   bobbing, slow rotation, dust motes, camera micro-drift.
5. **One signature moment.** Restraint: one unforgettable beat, not twenty effects.
6. **Invisible engineering wins.** Device-tier detection, adaptive quality, DPR caps,
   render-only-when-visible, reduced-motion static frame, WebGL fallback. Judges and users
   both feel it.

## STACK & HARD CONSTRAINTS

- Vite 8 + vanilla TypeScript + `three@0.185` (already installed). No React, no frameworks.
- **ADD these dependencies** (all free, small, industry standard):
  - `lenis` (smooth scroll, ~8KB) — latest
  - `gsap` (free standard license) + ScrollTrigger (bundled)
- Hand-rolled CSS for everything else; design tokens as CSS custom properties per DESIGN.md.
- `npm run build` (`tsc && vite build`) must pass with zero errors and zero unused imports.
- Static output for Cloudflare Pages; **all rankable content lives in real HTML** — the
  canvas renders atmosphere, never text that matters for SEO.
- Modern evergreen browsers; graceful degradation below that.

## DESIGN SYSTEM (non-negotiable — from DESIGN.md)

"Modern Corporate with Editorial Warmth" — **light theme**. NOT dark, NOT cyberpunk.

- Paper `#fcf9f2` · surfaces `#f6f3ec` / `#f0eee7` · cards `#ffffff`
- Primary deep indigo `#182442`, container `#2e3a59`, soft `#98a4c9`
- Secondary terracotta `#fea181`, deep `#924a30`
- Text `#1c1c18`, muted `#45464e`, borders `#e5e2db` / `#c6c6ce`
- Font: **Plus Jakarta Sans** everywhere (700 display, -0.02em; weight-driven hierarchy)
- Radii: 8px controls, 16px cards · soft indigo-tinted ambient shadows, no harsh drops
- Max content width 1280px · 8px spacing rhythm
- The 3D canvas blends into the page: scene background + fog = paper `#fcf9f2`

## HERO CONCEPT — "The Floating Toolbox" (rebuild spec)

A constellation of **construction tools floating in soft studio light** around a central
**verified badge** (indigo hexagon + cream checkmark — the trust promise). The story:
*hired help gathers around trust.* Tools pop in on load with staggered easeOutBack springs,
idle-float forever, and on scroll the whole constellation spreads, rotates, and pulls the
camera through it to the badge finale — **the signature moment**: the checkmark draws
itself, a soft ring shockwave emits, and the headline crossfades to
`Verified by payment, not placement.`

### Composition rules (this is where taste lives)

- **8 tools max, hero reads at 30% viewport width.** Every tool must read as a
  recognizable silhouette at small size — if a part is ambiguous at that scale, exaggerate
  it (chunky proportions, oversize grips, bold color separation).
- **Depth layering**: foreground tools (larger, slightly lower), mid tools, background
  accents (smaller, muted, fogged). Never one flat ring.
- **Asymmetry**: no equidistant orbit, no perfect symmetry. Vary radius, height, and
  yaw by ±20% with a seeded PRNG so the composition feels art-directed.
- **Negative space for text**: desktop keeps the left ~45% of the viewport clear of
  geometry; mobile stacks text on top (scene offset per viewport, not per breakpoint hack).
- Size hierarchy: the badge is the largest element; one "hero tool" (the hammer) sits
  foreground-right at ~1.3× the others and gets the best light.

### Lighting rig (the #1 quality lever — spec it exactly)

1. **Custom studio environment via PMREM** — build a `StudioEnvironment` scene containing
   ONLY bright emissive planes ("lightformers"), no meshes visible to the camera:
   - Large warm white softbox plane top-front-left (color `#fff6ec`, intensity 6)
   - Medium cool fill plane front-right (color `#dfe8ff`, intensity 2.5)
   - Narrow terracotta rim plane back-left (`#ffd9c4`, intensity 3)
   - Soft white bounce plane below-front (`#f2efe9`, intensity 1.2)
   Render with `pmrem.fromScene(envScene, 0.04)` → `scene.environment`.
   Tune so tool surfaces show soft, directional highlights — this is what reads as
   "studio product photography".
2. **Direct lights** (subtle, environment does the heavy lifting):
   - Hemisphere `#fff8ec` / `#d9d2c4`, 0.5
   - Key directional `#ffffff`, 0.9, position (8, 14, 9) — casts shadows
   - Terracotta rim directional `#fea181`, 0.4, from (-10, 5, -8)
3. **Color pipeline** (non-negotiable): `renderer.outputColorSpace = SRGBColorSpace`,
   `renderer.toneMapping = ACESFilmicToneMapping`, exposure 1.1. All texture color spaces
   set correctly. Verify no blown-out highlights on the badge glow or checkmark.
4. **Shadows**: PCF (default) with `shadow.radius = 6`, mapSize per device tier (below).
   Contact shadow: a soft radial-gradient `ShadowMaterial` plane at y ≈ -3.4 (opacity
   0.14, indigo tint) — grounds the tools without costing shadow passes.

### Materials (spec each — MeshPhysicalMaterial)

Shared material presets in `src/three/materials.ts`, one instance each, reused:

| Preset | color | roughness | metalness | clearcoat | clearcoatRoughness | envMapIntensity | used on |
|---|---|---|---|---|---|---|---|
| indigo | `#2e3a59` | 0.35 | 0.05 | 0.9 | 0.18 | 1.2 | badge, drill body, level |
| indigoDeep | `#182442` | 0.3 | 0.1 | 1.0 | 0.12 | 1.3 | badge hex (glossy lacquer) |
| terracotta | `#fea181` | 0.45 | 0 | 0.5 | 0.3 | 1.0 | handles, hat, roller |
| terracottaDeep | `#924a30` | 0.4 | 0 | 0.6 | 0.25 | 1.0 | grip rings, accents |
| steel | `#d6dae2` | 0.28 | 0.65 | 0.7 | 0.15 | 1.4 | heads, blades, jaws |
| charcoal | `#343b48` | 0.45 | 0.15 | 0.3 | 0.35 | 0.9 | drill chuck, battery |
| cream | `#f6f3ec` | 0.65 | 0 | 0.15 | 0.5 | 0.8 | level vials, checkmark |
| white | `#ffffff` | 0.3 | 0 | 0.9 | 0.1 | 1.2 | badge check glow |

- **All boxes → `RoundedBoxGeometry`** (three/addons) with radius ≈ 12% of min dimension;
  cylinders ≥ 24 segments; capsules ≥ 12 radial segments. Rounded edges catch light —
  this is a listed reason v1 looked cheap.
- Steel parts get subtle anisotropy (`anisotropy: 0.4`, `anisotropyRotation` varied) so
  brushed metal reads on the saw blade and wrench.
- The badge checkmark: `white` preset, small emissive bloom-friendly glow sprite behind.

### Motion system (rebuild — industry-standard)

1. **Lenis** for smooth scroll + **GSAP ScrollTrigger** with `scrub: true` timelines.
   Correct integration (known freeze bug — do exactly this):
   ```ts
   const lenis = new Lenis();
   lenis.on("scroll", ScrollTrigger.update);
   gsap.ticker.add((time) => lenis.raf(time * 1000));
   gsap.ticker.lagSmoothing(0);
   ScrollTrigger.addEventListener("pointerDown", () => lenis.stop());
   ScrollTrigger.addEventListener("pointerUp", () => lenis.start());
   ```
2. **Hero = one pinned scroll timeline.** `ScrollTrigger` pinning the hero for a 320vh
   track, one master timeline scrubbed 0→1 driving: camera path (see below), constellation
   spread (1→1.35×), rotation (0→~50°), tool height drift (staggered), badge assembly
   (0.55–0.8), checkmark draw + shockwave pulse (0.8–1), headline choreography.
   All tweens `ease: "none"` inside the scrubbed timeline (required for scrub).
3. **Camera grammar**: keyframed position + lookAt path with smooth tangents — start
   (0, 5.6, 26) lookAt (0, 1.8, 0) → end (0, 3.2, 19) lookAt (0, 2.8, 0); add damped
   pointer parallax (±2.1 x, ±1.1 y) and a 0.5° FOV "breathing" idle. The path must feel
   like a dolly shot — no visible velocity discontinuities at the pin boundaries.
4. **Idle life system** (runs always, untouched by scroll): per-tool bob
   (`sin(t·speed+phase)·0.3`), slow yaw rotation, badge float + pulse, 12 dust motes
   (soft sprites, cream/terracotta, alpha ≤ 0.25), camera micro-drift. Tools drift
   **through** the scroll timeline too — idle and scrubbed motion compose additively.
5. **Micro-interactions** (the "crafted" layer):
   - Hover raycast: tool springs to 1.16× + tilts toward cursor (damped rotation, not
     instant); cursor becomes pointer.
   - Scroll velocity nudges constellation yaw (velocity → offset, decays with spring).
   - Magnetic CTA buttons, spotlight cards, custom indigo cursor (existing v1 patterns —
     keep, they're correct).
   - Headline: fade+blur+drift out during the pinned sequence (blur 0→8px) — the
     "editorial" handoff between copy and 3D.
6. Keep `src/spring.ts` (damped harmonic oscillator) — it's correct and reused for hover
   and micro-interactions. Replace only the *scroll binding* with Lenis+GSAP.

### Post pipeline (cheap, tasteful)

- `EffectComposer` with: RenderPass → **UnrealBloomPass** (strength 0.3, radius 0.6,
  threshold 1.0 — the near-white paper must never bloom; only HDR badge/check highlights,
  desktop tier A only)
  → **FilmGrain+Vignette pass** (custom fullscreen shader, grain 0.03 strength, vignette
  0.25 — the "tactile paper" feel; runs all tiers, it's one quad).
- MSAA on (antialias: true, or SMAA pass if composer forces off).
- No other passes. Restraint is the brief.

### Performance & device tiers (the invisible engineering)

Detect tier once at boot: `Tier A` = desktop + `hardwareConcurrency ≥ 8` (+ deviceMemory
if available ≥ 8); `Tier B` = mobile or concurrency 4–7; `Tier C` = low-end mobile
(concurrency < 4) or no `deviceMemory`.

| Setting | A | B | C |
|---|---|---|---|
| DPR cap | 2 | 1.5 | 1 |
| Shadow map | 2048 | 1024 | 512 |
| Bloom | on | off | off |
| Dust motes | 12 | 8 | 0 |
| Tool segments | full | −1 level | −2 levels |
| Render scale | 1 | 1 | 0.85 |

- **Adaptive quality**: measure a rolling 1s fps average; if < 45 for 2s, step down one
  tier (shadow res → bloom off → render scale 0.85). Never step up again during a session
  (prevents thrash).
- Lazy-init WebGL after first paint (`requestIdleCallback`), pause the loop when the hero
  is off-screen (IntersectionObserver) and on `document.hidden`; dispose everything on
  context loss and show the poster.
- Pre-warm: render one frame at the end of the load-in so the first scrolled frame never
  hitches.
- Budgets: ≤ 40 draw calls, ≤ 60k triangles, no per-frame allocations in the loop
  (reuse temp vectors), no layout reads in the rAF loop.

### Accessibility & fallbacks

- `prefers-reduced-motion`: no Lenis, no scrub, no idle — render ONE static frame of the
  final composition (tools assembled, badge complete, checkmark drawn) with
  `hero.update(10, 1, 0.016)` style semantics; content fully visible; smooth scroll
  becomes native.
- WebGL unavailable/context lost: styled paper poster (existing v1 pattern) with the
  indigo hook mark — same visual language, conversion path intact.
- All interactive 3D affordances have keyboard/DOM equivalents; the waitlist form,
  FAQ, and all content work with JS partially disabled (progressive enhancement: content
  visible even if the canvas never initializes).

## PAGE SECTIONS (copy is final — do not rewrite)

1. **Nav** — fixed, paper glass on scroll. Logo (indigo→terracotta gradient hook + wordmark
   "HookMeApp"), links: How it works · Categories · For pros · Safety · FAQ, CTA `Join the
   waitlist`. Mobile: hamburger → full-screen paper overlay, staggered links (v1 pattern).
2. **Hero** — the pinned 3D sequence above. Copy:
   - Eyebrow: `Launching in Chicago`
   - H1: `Trusted pros in your neighborhood. Verified by payment, not placement.` (gradient
     span on the second sentence: indigo→terracotta-deep)
   - Sub: `HookMeApp connects you with local pros backed by payment-verified reviews — every
     rating comes from a real, completed, paid job. No paid placement. No fake stars.`
   - CTAs: `Join the waitlist` (primary indigo) · `How it works` (ghost)
   - Trust chips: `100% payment-verified reviews` · `$500 job guarantee` · `Launching in Chicago`
3. **Stats bar** — spring count-up on scroll into view: `100% payment-verified reviews` ·
   `$500 job guarantee` · `0 paid placement` · `1 flat fee for pros`
4. **How it works** — 4 steps with connecting indigo→terracotta line:
   `Post what you need` → `Compare verified pros` → `Book & pay in app` (escrow) →
   `Review the real outcome` (payment-verified)
5. **Differentiator** — `Paid placement is dead.` Two spotlight cards: *Old marketplaces*
   (✕ list: bought reviews, ads on top, whoever pays wins) vs *HookMeApp* (✓ list: reviews
   tied to real payments, ranking earned, no sponsored results, earned badges)
6. **Categories** — 10 chips (Home repair · Cleaning · Moving & hauling · Tutoring · Pet
   care · Fitness & wellness · Design & decorating · Events & parties · Auto & bike · Tech
   help) with the existing inline SVG icons
7. **For pros** — `Stop paying to be found. Start being trusted.` + 5 check bullets (flat
   fee, compounding reviews, earned badges, dashboard, no bidding wars) + `Get early pro
   access` CTA
8. **Safety & guarantee** — 4 cards: Escrow payments · $500 job guarantee · Verified pros
   (ID + background) · In-app chat with dispute mediation
9. **Launch CTA** — `Launching in Chicago. Your neighborhood first.` + waitlist form
   (name/email/neighborhood select) → POST `/api/waitlist` (Pages Function) → success
   check animation; mailto fallback. Fine print: HookMeApp, Inc. · Delaware C-Corporation ·
   admin@hookmeapp.com · +1 773 888 1177
10. **FAQ** — accessible accordion (existing 6 Q&As, aria-expanded, spring height)
11. **Footer** — deep indigo; brand, site links, legal placeholders, company block,
    `© 2026 HookMeApp, Inc.`

## DELIVERABLES — file structure

```
index.html                  — full semantic markup, meta/OG, JSON-LD (Organization + FAQ)
src/main.ts                 — boot: tier detect, lazy init, Lenis+GSAP wiring, sections
src/style.css               — DESIGN.md design system (v1 structure is correct, keep it)
src/spring.ts               — damped harmonic oscillator (keep from v1)
src/motion.ts               — Lenis init + gsap.ticker integration + reduced-motion
src/scroll/timeline.ts      — master pinned scroll timeline (camera, constellation, copy)
src/three/renderer.ts       — renderer, color mgmt, composer, adaptive quality, tiers
src/three/studio.ts         — PMREM lightformer environment + direct lights + shadow rig
src/three/materials.ts      — shared MeshPhysicalMaterial presets (table above)
src/three/tools.ts          — tool builders: RoundedBoxGeometry, lathe handles, bevels
src/three/scene.ts          — composition, idle life system, hover raycast, dispose
src/three/post.ts           — bloom + grain/vignette passes
src/sections.ts             — nav, stats, FAQ, spotlight, magnetic, cursor (keep v1 logic)
src/waitlist.ts             — form validation + fallback (keep from v1)
functions/api/waitlist.ts   — Pages Function stub (keep from v1)
src/constants.ts            — ALL tunables in one exported object: camera keyframes,
                              spread/rotation values, tier table, colors, timings
```

`src/constants.ts` is mandatory — every magic number referenced above (and any you add)
lives there with a comment, so the owner can art-direct without reading shader code.

## ACCEPTANCE CRITERIA — check every one before you finish

**Visual:**
- [ ] Tools read as recognizable silhouettes at 30% viewport width, unlit
- [ ] Surfaces show soft directional studio highlights (env lightformers working); no
      flat "plastic" fills; no blown-out whites on badge glow or checkmark
- [ ] Badge reads glossy lacquer (clearcoat visible as a highlight streak, not a mirror)
- [ ] Contact shadows visible under every tool; fog blends canvas into paper
- [ ] Text zone stays legible over the canvas at every scroll position
- [ ] The signature moment (checkmark draw + shockwave + headline handoff) lands between
      0.8–1.0 progress with the camera push

**Technical:**
- [ ] `tsc && vite build` clean; zero console errors/warnings in dev and prod builds
- [ ] 60fps tier A / 45fps tier B on the scroll timeline (no per-frame allocations, no
      layout thrash)
- [ ] Pause when off-screen; adaptive quality steps down under load; no WebGL leak on
      dispose (all geometries/materials/textures/passes disposed)
- [ ] Reduced-motion renders the identical final composition statically
- [ ] WebGL-less browsers get the poster; content + conversion path fully usable without
      JS canvas
- [ ] All copy matches this brief character-for-character

**Craft:**
- [ ] No two tools share the same yaw drift or bob phase; nothing moves on a straight
      line; every easing is spring/back-curved or scrubbed, never linear
- [ ] The idle scene is interesting at second 10 — not just second 0
- [ ] One signature moment, not twenty effects

## OUTPUT FORMAT

Respond with ONLY the code files, each in a fenced block whose first line is the path
(`### src/constants.ts`), in the order listed above. No commentary between files, no
summary. Then a final short "TUNING GUIDE" section listing the 10 constants most likely to
need art direction and their suggested first-adjustment values. The user will paste the
files straight into the repo and run `npm run build`.
