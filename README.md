# salekin-dev

> Personal portfolio of **Md Salekin Newaz — Senior Software QA Engineer** (ISTQB® Certified, Brain Station 23, Dhaka).

## 🌐 [salekin-dev.vercel.app](https://salekin-dev.vercel.app)

**The live site is here →** <https://salekin-dev.vercel.app>

[![Live Site](https://img.shields.io/badge/🌐_Live_Site-salekin--dev.vercel.app-7c3aed?style=for-the-badge&logo=vercel&logoColor=white)](https://salekin-dev.vercel.app)
[![E2E Report](https://img.shields.io/badge/📊_Allure_Report-Latest_Run-ff69b4?style=for-the-badge&logo=githubactions&logoColor=white)](https://salekinnewaz.github.io/salekin-dev/)
[![ISTQB Certified](https://img.shields.io/badge/ISTQB®-Certified-22c55e?style=for-the-badge&logo=istqb&logoColor=white)](https://salekin-dev.vercel.app)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Prisma + Turso](https://img.shields.io/badge/Prisma_+_Turso-libSQL-2d3748?style=for-the-badge&logo=prisma&logoColor=white)](https://turso.tech)

---

## What this is

The source for [salekin-dev.vercel.app](https://salekin-dev.vercel.app) — a single-author portfolio showcasing QA engineering work, projects, and credentials.

**Key pages:** hero with live terminal + animated capability orbit, experience timeline, recommendations, projects with markdown case studies, contact form (DB-persisted), admin panel.

**Highlights:**
- ⚡ **Next.js 15** App Router, React 19, server components + server actions
- 🎨 **Tailwind CSS 4** with custom design tokens (light + dark)
- 🗄️ **Prisma 5 + Turso** (libSQL) in production, SQLite locally
- 🧪 **Playwright** for E2E + visual regression
- 🤖 **AI-driven QA** theme — features a live `HeroTerminal` that types through a fixed script
- ♿ **a11y-first**: skip link, focus rings, reduced-motion respected everywhere
- 🔍 **SEO**: JSON-LD (`Person` + `WebSite` + `WebPage` + `Article` + `BreadcrumbList`), sitemap, robots.txt, OG image
- 🚀 **Edge-cached**: ISR (`revalidate = 3600`) on every public route; versioned assets served `immutable`
- 📱 **Installable PWA**: `app/manifest.ts` + generated 192/512 app icons
- 📈 **Vercel Analytics + Speed Insights**, with custom events on the high-intent actions
- 📬 **Contact form** with rate limiting + spam guard, persists to DB

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict, `noUncheckedIndexedAccess`) |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Database | SQLite (local) / Turso libSQL (prod) |
| ORM | Prisma 5.22 (`driverAdapters`) |
| Forms | react-hook-form + zod |
| Auth | NextAuth (admin panel) |
| Email | Resend |
| Hosting | Vercel |
| Package manager | pnpm |

---

## Local development

```bash
# 1. Install
pnpm install

# 2. Set up local DB
pnpm db:push
pnpm db:seed

# 3. Run
pnpm dev          # http://localhost:3000
```

Requires Node 20+, pnpm 9+. See `.env.example` for required env vars (DB URL, auth secret, etc).

### Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Next.js dev server |
| `pnpm build` | Production build |
| `pnpm test` | Run vitest unit + integration tests |
| `pnpm qa:gate` | Run the Playwright quality gate (builds, then tests the built site) |
| `pnpm qa:gate:ui` | Playwright's interactive UI mode |
| `pnpm qa:gate:report` | Open the last Playwright HTML report |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | `next lint` |
| `pnpm db:push` | Push Prisma schema to DB |
| `pnpm db:seed` | Seed with sample data |
| `pnpm deploy` | Deploy to Vercel prod (requires `vercel login`) |

---

## 🛡️ Quality Gate

The portfolio tests itself. `tests/portfolio.spec.ts` is a Playwright suite that drives the
**production build** — not a dev server — and asserts the things a reviewer would check:

| Area | What it asserts |
|---|---|
| **Public routes** | All 12 routes return 200 and render their exact `h1` |
| **Runtime health** | Zero console errors and zero failed requests on every route |
| **Links & images** | Every internal link resolves to 200; no broken image; every image has `alt` text; hash links point at elements that exist |
| **Contact form** | Empty submission is blocked, a malformed email is rejected with a specific message, and a valid submission reaches the confirmation state |
| **Accessibility** | Landmarks present, exactly one `h1` per page, a title and `lang` on every page, and the skip-link is reachable and functional by keyboard |
| **Quality badge** | The footer's Quality Gate badge points at this workflow |
| **Caching** | The homepage is edge-cached (not `no-store`); `/profile-image` is a cacheable `200` with `immutable`, not a redirect |
| **PWA** | The manifest is valid JSON with the install metadata, and every icon it declares resolves at the exact pixel size it claims |
| **CSP** | The Vercel analytics and speed-insights scripts load with zero Content-Security-Policy violations |

The suite runs in CI via [`.github/workflows/qa-gate.yml`](./.github/workflows/qa-gate.yml),
and the run is reported by **[`playwright-summary-reporter`](https://github.com/salekinnewaz/playwright-summary-reporter)**
— the author's own package — which writes straight into the GitHub Actions Job Summary.

The footer carries a live badge showing the latest run's result. It reads the GitHub Actions
API server-side, cached hourly, and degrades to a neutral "status unknown" rather than
claiming a pass it cannot verify.

```bash
pnpm build && pnpm qa:gate
```

---

## 📈 Analytics

[Vercel Web Analytics](https://vercel.com/docs/analytics) and [Speed Insights](https://vercel.com/docs/speed-insights) are mounted in the root layout. Both inject a **first-party** script (`/_vercel/insights/script.js`, `/_vercel/speed-insights/script.js`), so the site's Content-Security-Policy already permits them under `script-src 'self'` / `connect-src 'self'` — no policy loosening required.

Custom events are tracked on the high-intent actions, defined in `lib/analytics/events.ts`:

| Event | Fires when | Properties |
|---|---|---|
| `calendly_click` | A visitor clicks through to the discovery-call scheduler | `source` (`services` \| `contact`) |
| `resume_open` | A visitor opens the resume preview modal | `source` (`hero` \| `footer`) |
| `contact_submit` | A contact form submission **succeeds** | `service` |
| `case_study_open` | A visitor opens a case study | `slug`, `source` (`work_section` \| `project_card`) |

`contact_submit` fires only after the server accepts the enquiry — a blocked or failed send is not a conversion.

Both the event names and the wiring are covered by tests (`lib/analytics/events.test.ts`, `components/site/AnalyticsEvents.test.tsx`), and the quality gate proves the scripts load under the CSP with zero violations.

---

## Deployment

Deployed to **Vercel** at [salekin-dev.vercel.app](https://salekin-dev.vercel.app). See [`DEPLOY.md`](./DEPLOY.md) for the full deployment architecture (Turso OIDC, Vercel env vars, marketplace integration, etc).

`git push origin main` **is** wired to auto-deploy — two GitHub Actions workflows run in parallel: `ci.yml` typechecks, unit-tests and builds, then deploys to Vercel production via the `vercel` CLI (the GitHub App isn't installed because the Vercel project was created via CLI, so the CLI path is used instead); `qa-gate.yml` runs the Playwright quality gate against the production build. PRs run both, no deploy.

---

## Project structure

```
app/                     # Next.js App Router pages
  page.tsx               # Home (hero + sections) — ISR, revalidate 3600
  about/                 # About page
  projects/[slug]/       # Project case studies (markdown)
  blog/                  # Blog index + posts
  contact/               # Contact form
  admin/                 # Admin panel (auth-gated)
  api/                   # Route handlers
  manifest.ts            # PWA web app manifest
  icon.tsx               # Generated 192/512 app icons
  profile-image/         # Admin-managed portrait, served immutable
components/site/         # Hero, sections, cards
lib/                     # DB, queries, auth, utils
  analytics/events.ts    # Custom Vercel Analytics events
prisma/                  # Schema + migrations
public/                  # Static assets
scripts/                 # Deploy + maintenance scripts
tests/                   # Vitest setup + helpers, plus the Playwright gate
  setup.ts               # Vitest global setup (test DB push + seed)
  dom-setup.ts          # jest-dom matchers for Vitest
  helpers/db.ts         # Prisma client bound to the test database
  portfolio.spec.ts      # Playwright quality gate — routes, links, a11y, forms, caching
playwright.config.ts     # Playwright config — builds, serves and reports
```

---

## License

MIT — see [LICENSE](./LICENSE) (add if/when you publish one).

---

**📫 [Get in touch](https://salekin-dev.vercel.app#contact)** · [LinkedIn](https://linkedin.com/in/salekinnewaz) · [Email](mailto:hello@salekin.dev)
