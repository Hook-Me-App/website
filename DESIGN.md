---
name: Sophisticated Human Service Marketplace
colors:
  surface: '#fcf9f2'
  surface-dim: '#dcdad3'
  surface-bright: '#fcf9f2'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3ec'
  surface-container: '#f0eee7'
  surface-container-high: '#ebe8e1'
  surface-container-highest: '#e5e2db'
  on-surface: '#1c1c18'
  on-surface-variant: '#45464e'
  inverse-surface: '#31312c'
  inverse-on-surface: '#f3f0ea'
  outline: '#75777e'
  outline-variant: '#c6c6ce'
  surface-tint: '#525e7f'
  primary: '#182442'
  on-primary: '#ffffff'
  primary-container: '#2e3a59'
  on-primary-container: '#98a4c9'
  inverse-primary: '#bac6ec'
  secondary: '#924a30'
  on-secondary: '#ffffff'
  secondary-container: '#fea181'
  on-secondary-container: '#78361d'
  tertiary: '#1e2531'
  on-tertiary: '#ffffff'
  tertiary-container: '#343b48'
  on-tertiary-container: '#9ea5b4'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2ff'
  primary-fixed-dim: '#bac6ec'
  on-primary-fixed: '#0d1a38'
  on-primary-fixed-variant: '#3a4666'
  secondary-fixed: '#ffdbcf'
  secondary-fixed-dim: '#ffb59c'
  on-secondary-fixed: '#390c00'
  on-secondary-fixed-variant: '#75331b'
  tertiary-fixed: '#dce2f3'
  tertiary-fixed-dim: '#c0c7d6'
  on-tertiary-fixed: '#151c27'
  on-tertiary-fixed-variant: '#404754'
  background: '#fcf9f2'
  on-background: '#1c1c18'
  surface-variant: '#e5e2db'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 48px
  xl: 80px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 64px
---

## Brand & Style
This design system balances the structural reliability of a premium financial institution with the approachability of a human-centric social platform. It targets a discerning audience looking for professional services provided by real people.

The style is **Modern Corporate with Editorial Warmth**, expressed on the site as *"The Workshop, photographed"*: warm paper, deep indigo structure, terracotta warmth, and 3D product objects lit like a studio shoot (custom lightformer environment, clearcoat lacquer materials, soft contact shadows). One signature 3D moment (hero tableau → verified-seal finale) plus a meaningful reprise (the founding-neighbor badge at the waitlist); the rest of the page is editorial DOM craft. It avoids the sterility of pure SaaS by utilizing a tactile paper-like foundation and organic accent colors. The result is a UI that feels established and stable (Deep Indigo) yet remains deeply personal and welcoming (Soft Terracotta). High-quality whitespace and clear typographic hierarchy convey expertise and premium value.

## Colors
The palette is anchored by **Deep Indigo**, used for primary actions, navigation, and structural elements to instill professional trust. **Soft Terracotta** serves as the human pulse of the system, used sparingly for secondary actions, highlights, and moments of connection.

The foundation is a warm, off-white **Paper (#FBF8F1)** which reduces eye strain and feels more artisanal than pure white. Surface containers use a slightly more neutral, desaturated tone to create a sophisticated layered effect without appearing "muddy." Use high-contrast Indigo text for readability, and the secondary Terracotta for interactive elements that require a softer, more inviting touch.

## Typography
The site pairs two faces:

- **Fraunces** (variable, WONK axis on italics) for display headlines, big stat numerals, and step numbers. Editorial, characterful, weight-driven hierarchy (480–580 weights, not 700s).
- **Plus Jakarta Sans** for UI and body: buttons, nav, forms, lists, labels. Cohesive, modern, friendly.

Italic Fraunces accents (`.accent`) carry the human pulse in headlines — set with `WONK 1` for the wonky editorial signature. For larger display sizes, we employ a tighter letter-spacing; body text remains generous in line height to ensure maximum readability on the warm background. Labels and utility text use a medium weight to stand out against the soft container tones.

## Layout & Spacing
The layout follows a **Fluid Grid** with a maximum content width of 1280px to maintain a premium, editorial feel on ultra-wide displays. We utilize an 8px base unit for all rhythmic spacing.

On desktop, a 12-column grid is used with 24px gutters. For mobile, the grid collapses to 4 columns with 16px margins. Sections are separated by generous vertical whitespace (lg and xl units) to allow the "Paper" surface to breathe, reinforcing the marketplace's sophisticated positioning.

Mobile hero art direction: the copy stack (eyebrow, headline, sub, two compact CTAs) owns the top ~60% of the viewport; the 3D tools scatter down the freed bottom third inside the camera's shifted portrait window, with the screwdriver kissing the right edge for depth. The hero track is 240vh on mobile (vs 300vh desktop) — same beats, less thumb-miles. At the finale, the seal lands *below* the centered wordmark (desktop: side by side), and the reprise coin docks above the waitlist form at half scale.

The badge artwork (`public/badge.png`) ships with a muted slate field — the blue is desaturated in the file itself (~(67,72,87) where brand indigo is (24,36,66)). On upload the site re-grades it (see `loadBoostedTexture` in `src/three/textures.ts`): a mild global chroma boost plus repainting the dark blue family as brand indigo, luminance-preserving so the emblem stays legible. The coin's enamel face uses low `envMapIntensity` so studio light doesn't wash the printed color. The source file is never touched.

## Elevation & Depth
Depth is conveyed through **Tonal Layering** supplemented by **Ambient Shadows**. Instead of harsh drop shadows, we use very soft, multi-layered blurs with a slight indigo tint (e.g., Indigo at 4% opacity) to ground elements.

- **Level 0 (Surface):** The Paper base (#FBF8F1).
- **Level 1 (Containers):** The neutral-warm tone (#F2EFE9), used for grouped content like list items or profile sections.
- **Level 2 (Cards):** Raised surface with a soft, diffused shadow. Used for interactive service cards.
- **Level 3 (Modals/Overlays):** Significant depth with a background blur (Backdrop Filter) to maintain the sophisticated social feel.

## Shapes
The design system utilizes a **Rounded** shape language (8px base). This specific radius provides a "softly structured" appearance—it is friendly enough to feel human but sharp enough to appear professional and organized.

Buttons and input fields follow the base 0.5rem (8px) rounding. Larger components like cards or modal containers may scale up to 1rem (16px) to maintain visual harmony with their larger surface area.

## Components

### Buttons
Primary buttons use the Deep Indigo background with white text. Secondary buttons use a ghost style with an Indigo border or the Soft Terracotta for "social" actions like 'Message' or 'Follow'. Transitions should be subtle, with a slight darkening of the background color.

### Cards
Service and Profile cards are the heart of the marketplace. They use a Level 2 elevation (soft shadow) and Level 2 roundedness. Padding should be generous (24px) to emphasize the premium nature of the content.

### Input Fields
Inputs use the Paper background with a subtle Level 1 border. On focus, the border transitions to Deep Indigo with a 2px stroke. Error states should use a muted red that complements the Terracotta.

### Chips & Tags
Used for service categories or skill sets. These should have a Level 1 container background with `label-sm` typography. They represent the "marketplace" aspect and should feel organized and easy to scan.

### Profile Imagery
User avatars should always be circular or highly rounded (16px+) to emphasize the human element. Service hero images should use the standard 8px rounding to maintain the UI's structural integrity.