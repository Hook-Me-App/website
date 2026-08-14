# HookMeApp — Website Content Plan

> **Status:** Draft v1. Copy below is written from the current positioning ("local marketplace for
> neighborhood services — built around payment-verified reviews rather than paid placement",
> launching in Chicago). **Cross-check every claim against the product wiki**
> (wiki.platformtoolsmith.com — Outline, Google SSO) before shipping. Items marked `[WIKI]`
> need confirmation from wiki docs.

---

## Positioning (one sentence)

> HookMeApp is a local services marketplace where every review is **payment-verified** — pros
> can't buy placement or fake their reputation, so neighbors can book with confidence.

## Target audiences (two-sided)

| Audience | Job to be done | Core message |
|----------|---------------|--------------|
| **Homeowners / neighbors (buyers)** | Find a trustworthy local pro fast, without getting burned | "Reviews you can trust — every star is payment-verified" |
| **Local pros (sellers)** | Get quality leads without paying for ads or losing margin | "Flat fee, real reviews, no paid-placement arms race" |

---

## Page sections (scroll order)

### 1. Nav
- Logo: **Hook** mark + "HookMeApp" wordmark
- Links: How it works · Categories · For pros · Safety · FAQ
- CTA: **Join the waitlist** (primary, neon)
- Mobile: hamburger → full-screen overlay menu

### 2. Hero — 3D interactive centerpiece
- **H1:** `Trusted pros in your neighborhood. Verified by payment, not placement.`
- **Sub:** `HookMeApp connects you with local pros backed by payment-verified reviews — every
  rating comes from a real, completed, paid job. No paid placement. No fake stars.`
- **CTAs:** `Join the waitlist` (primary) · `How it works` (ghost)
- **Trust chips under CTA:** `100% payment-verified reviews` · `$500 job guarantee` ·
  `Launching in Chicago`
- **3D scene:** holographic neighborhood grid (city blocks + a central verified-badge /
  hook core) that unfolds on scroll — see the Kimi prompt for the full spec.

### 3. Stats bar (count-up on scroll)
- `0` fake reviews — payment verification only
- `$500` guarantee on every booked job
- `0` paid placement — ranking is earned, not bought
- `1` flat fee for pros — no surprises

### 4. How it works (buyers)
1. **Post what you need** — describe the job, budget, and when. (Or browse pros by category.)
2. **Compare verified pros** — see payment-verified ratings, completed jobs, and badges.
3. **Book & pay in app** — payment is held securely until the job is done.
4. **Review the real outcome** — only completed, paid jobs can be reviewed. `[WIKI: confirm
   review eligibility rules]`

### 5. The differentiator — "Paid placement is dead"
Side-by-side contrast block:
- **Old marketplaces:** reviews you can buy, ads at the top, pros who pay win — not pros who
  deliver.
- **HookMeApp:** every review is tied to a real payment; ranking reflects verified performance.
  No sponsored results, ever.
- Visual: toggle/contrast animation, or two cards that fight for attention.

### 6. Categories `[WIKI: confirm final list]`
Grid of chips/cards (icon + name + example jobs):
Home repair · Cleaning · Moving & hauling · Tutoring · Pet care · Fitness & wellness ·
Design & decorating · Events & parties · Auto & bike · Tech help
(Each links to a future category page — anchor only for MVP.)

### 7. For pros (sellers)
- **Headline:** `Stop paying to be found. Start being trusted.`
- Bullets: one flat transaction fee, no subscription tiers; payment-verified reviews that
  compound into real reputation; earned badges (`Top Pro`, `Fast Responder`, `Neighborhood
  Favorite`); simple dashboard with job history and stats; your listings are exclusive — no
  race-to-the-bottom bidding. `[WIKI: confirm fee model — analysis recommended 8–10% flat
  commission, MVP]`
- CTA: `Get early pro access` (waitlist variant)

### 8. Safety & guarantee
- Payment held in escrow until job completion — no pay-before-work.
- **$500 job guarantee** on every booking. `[WIKI: confirm amount + terms]`
- Pros go through ID + background verification; badges shown on profile.
- In-app chat keeps every conversation on record; disputes are mediated.
- Grid of 4 cards with icons.

### 9. Chicago launch + waitlist CTA
- **Headline:** `Launching in Chicago. Your neighborhood first.`
- Sub: join the waitlist to get early access + a founding-neighbor badge.
- Email capture form (name + email + neighborhood select) — wire to whatever form backend
  you use (Formspree/Cloudflare Worker later; static mailto fallback for MVP).
- Small print: `HookMeApp, Inc. · Delaware C-Corporation · admin@hookmeapp.com · +1 773 888 1177`

### 10. FAQ (accordion)
1. **How are reviews verified?** — Every review requires a completed, paid job in the app.
   Buyers and pros are matched to the actual transaction. `[WIKI]`
2. **How do you stop fake reviews?** — No review can be left without a real payment record;
   suspicious patterns are flagged. `[WIKI: fraud-detection details]`
3. **What does it cost?** — Free to browse and book. Pros pay one flat fee per completed job.
   `[WIKI: exact %]`
4. **Is my payment protected?** — Yes — held in escrow, released when the job is done, backed
   by a $500 guarantee. `[WIKI: terms]`
5. **When will it launch in my city?** — Chicago first, neighborhood by neighborhood. Join the
   waitlist to vote for your neighborhood.
6. **I'm a pro — how do I get listed?** — Sign up for early pro access; onboarding is
   ID-verified. `[WIKI: onboarding flow]`

### 11. Footer
- Logo + one-liner · nav links · categories · legal (`Privacy`, `Terms` — placeholders)
- Company block: HookMeApp, Inc. — Delaware C-Corporation · admin@hookmeapp.com ·
  +1 773 888 1177
- © 2026 HookMeApp, Inc.

---

## Open questions for the wiki (`[WIKI]` items)

1. Exact fee model for pros (flat % per job? subscription?).
2. Guarantee amount & terms ($500? first-N-jobs promo?).
3. Review eligibility rules (only paid jobs? only completed?).
4. Category list — final taxonomy.
5. Verification flow details (ID check provider? background check?).
6. Waitlist form backend preference.
7. App store links / launch date if announced.
8. Brand assets: logo files, color tokens, existing design language.
