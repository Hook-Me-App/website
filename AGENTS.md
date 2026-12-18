# website: AGENTS.md

The HookMeApp marketing site. Static Vite + TypeScript build with a Three.js hero, deployed to Cloudflare Pages at https://www.hookmeapp.com, plus two Pages Functions for the waitlist. This file is the constitution for agents and people working here. Read it before editing.

## What exists today (2026-12-17)

- One page, art-directed as "The Workshop, photographed". Warm paper, deep indigo, terracotta. One WebGL stage for the hero tableau and the verified-seal finale; a seal reprise at the waitlist. The rest is editorial DOM.
- All 3D objects are procedural. No external model assets.
- The waitlist is a Pages Function: Turnstile verify, per-IP throttle, email dedupe, KV write. Clickwrap consent (`consent`, `termsVersion`, `consentAt`) is required and stored.
- `/privacy/` and `/terms/` are drafts and carry `X-Robots-Tag: noindex` until counsel signs off.

```mermaid
flowchart LR
  V[Visitor] --> P[Cloudflare Pages<br>hookmeapp-prod]
  P --> S[Static site dist<br>Vite + Three.js + GSAP + Lenis]
  P --> F[Pages Function /api/waitlist]
  F --> T[Turnstile verify]
  F --> R[KV per-IP throttle 20/hour]
  F --> K[(KV hookme-waitlist<br>key = email)]
  A[Admin bearer token] --> F2[Pages Function /api/waitlist/admin]
  F2 --> K
```

## Stack, layout, and navigation map

Vite 8, TypeScript 6, Three.js 0.185, GSAP, Lenis, Cloudflare Pages and Pages Functions. Node 22 in CI. No test runner.

| Path | What it is |
|---|---|
| `index.html` | Page markup, meta tags, fonts, sections |
| `src/main.ts` | Entry point: sections, scroll, WebGL boot |
| `src/constants.ts` | All art-direction tunables: palette, lighting, camera, hero beats, tiers |
| `src/three/` | Renderer, scene, studio lightformers, materials, post, procedural tools, textures |
| `src/motion.ts`, `src/scroll.ts`, `src/scroll/timeline.ts`, `src/spring.ts` | Motion and scroll timeline |
| `src/sections.ts` | Section reveals and page behavior |
| `src/waitlist.ts` | Waitlist form widget, Turnstile token, consent fields |
| `src/style.css` | Styles and responsive rules |
| `functions/api/waitlist.ts` | Signup endpoint |
| `functions/api/waitlist/admin.ts` | Read-only admin list and CSV export |
| `public/_headers` | CSP, HSTS, frame denial, permissions policy |
| `public/badge.png`, `public/badge.webp` | Seal artwork; `src/three/textures.ts` re-grades it on upload |
| `public/privacy/`, `public/terms/` | Draft legal pages, noindex |
| `DESIGN.md` | Brand tokens, typography, spacing, component guidance |
| `docs/content-plan.md` | Section-by-section content, with `[WIKI]` flags |
| `docs/kimi-k3-prompt.md`, `docs/research-notes.md` | Source material |
| `wrangler.toml` | Pages config, project name, `WAITLIST_KV` binding |

## Commands and proof

```bash
npm install
npm run dev                      # local dev server
npm run build                    # tsc then vite build to dist/; expect exit 0
npm run preview                  # preview the production build
```

There are no automated tests. `npm run build` is the minimum proof. For a visual or 3D change, run `npm run preview`, check the hero and the waitlist at desktop width and at 390 px, and stop the server before you finish.

Waitlist local proof:

```bash
npm run build
wrangler pages dev dist
curl -X POST localhost:8788/api/waitlist \
  -H 'Content-Type: application/json' \
  -d '{"name":"T","email":"t@example.com","turnstileToken":"XXXX.DUMMY.TOKEN.XXXX","consent":true,"termsVersion":"1.0"}'
```

Use local mode only for this. Do not insert test signups into production KV. Local `.dev.vars` holds test Turnstile keys; never commit it.

Deploy proof:

```bash
curl -sI https://www.hookmeapp.com | head -5   # expect 200 and the security headers
curl -s https://www.hookmeapp.com/robots.txt   # expect the sitemap and canonical host
```

## Hard rules

- **Never commit `.env.cloudflare`, `.dev.vars`, `.op/`, or any token.** Production secrets are Pages secrets: `TURNSTILE_SECRET` and `WAITLIST_ADMIN_TOKEN`. Deployment secrets are `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- **Never read or copy the contents of `.env.cloudflare` or `.op/` into chat, docs, or code.**
- **Content-Security-Policy lives in `public/_headers`.** A new external script, style, font, frame, or connect target needs a matching CSP entry. Never widen the CSP to `unsafe-eval` or `*`.
- **Use the Hook Me Cloudflare account (`Admin@hookmeapp.com's Account`, id `8910fbd5b3530c762a538e0cad9927ca`).** `wrangler login` points at a different account. Use `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; do not trust `wrangler whoami`.
- **The KV key is the lowercased email.** Deleting the key deletes the signup. `rl:` keys are per-IP throttle buckets and are not signups. The admin export contains personal data: never commit an export or paste it into a PR.
- **Keep consent fields required in the signup path.** A signup without `consent: true` is rejected. Do not weaken validation, Turnstile, or the rate limit.
- **Art tunables live in `src/constants.ts`.** Change composition there before changing geometry code. Palette and type rules are in `DESIGN.md`.
- **Claims about the product need a source.** `docs/content-plan.md` marks unverified claims with `[WIKI]`; check them against the product wiki before stating them as fact. The site says Chicago while `hook-me-app/AGENTS.md` says Illinois: confirm the launch geography with a person before changing it.
- **Legal pages stay `noindex`** until counsel signs off. Do not remove the `X-Robots-Tag` block.
- Writing style: plain short sentences. No em dashes or double hyphens.

## How an agent works here

### Loop

1. Read this file, `README.md`, `DESIGN.md` for visual work, and the code you will touch.
2. Do one objective. Put other findings in your report, not in the diff.
3. Make the smallest change that holds.
4. Run `npm run build` and show the output. For visual work, run the local preview and check both viewports.
5. Retry once after a fix. A third identical failure is an escalation with the exact command and output.
6. Commit on a branch, push, and open a PR with what changed, why, and the proof. Conventional commits.

### Autonomy matrix

| Action | Agent may do without asking | Stop and ask, or leave to a person |
|---|---|---|
| Read the repo, edit files, run build and local preview | Yes | Never |
| Branch, commit, push, open a PR | Yes | Never push to `main` |
| Start `npm run preview` or `wrangler pages dev` and stop it before you finish | Yes | Never |
| Deploy to production (push to `main` or manual `wrangler pages deploy`) | No | A person merges to `main` |
| Change a secret, rotate a token, change Turnstile or Access settings | No | Ask first |
| Export or read waitlist personal data | No | Ask first |
| Change `AGENTS.md` or `.github/workflows/` | Yes, on a branch | Review by a person |

### Decide or ask

Decide reversible, local choices yourself and say why in one line. Ask in a question with a recommended option first for hard-to-reverse choices: production deploy, secrets, CSP widening, removing consent or legal guards, waitlist data changes, or new claims about the product. If no question tool exists, state the assumption, pick the safest default, and continue on the parts that do not depend on the answer.

### Self-learning

When the person corrects you, or you hit a trap this file does not name, add a one-line rule under `## Lessons` in the same PR. Name the exact path or command.

### Review checklist

- The change serves the stated goal and does nothing nearby.
- Every claim in the PR body has evidence: build output, curl response, or `file:line`.
- `npm run build` passes.
- No secret, token, or personal data in the diff, logs, or PR body.
- CSP in `public/_headers` matches every new resource origin.
- Waitlist validation, Turnstile, rate limit, and consent are unchanged or stronger.
- Legal pages stay noindex.
- Visual changes respect `DESIGN.md` and work at desktop and 390 px.
- README and docs match the new behavior.

## Lessons

Add new lessons at the end.

- The CSP is strict and lives in `public/_headers`. A new external origin without an entry fails quietly at runtime.
- `wrangler pages dev dist` runs on port 8788 with test keys from `.dev.vars`. Use the dummy Turnstile token `XXXX.DUMMY.TOKEN.XXXX` there.
- The waitlist admin export is personal data. Never commit it.
- The Cloudflare Pages workflow skips itself when `CLOUDFLARE_API_TOKEN` is missing. A green run can mean skipped, not deployed.
