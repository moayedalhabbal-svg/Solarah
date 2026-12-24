# Architecture

## Data flow

1. `src/pages/Calculator.jsx` collects answers in four steps. `src/lib/DesignContext.jsx` keeps them and `src/lib/answers.js` turns them into engine inputs, a saved row or a link.
2. `src/data/solarResource.js` loads a typical solar year: a bundled city, NASA POWER for other points, or the nearest city if NASA cannot be reached.
3. `computeDesign(inputs, data)` in `src/engine/design.js` returns one frozen result. It uses only `src/engine` and `src/data`, so it runs the same in a browser and in a test.
4. Every page reads that result and calculates nothing itself: `/system-design`, `/report`, the drawings, the parts list and the facts given to the AI helper (`src/lib/aiFacts.js`).
5. A link or a saved report carries the answers, not the results. Opening one calculates it again.

| Folder | Holds |
|---|---|
| `src/data` | numbers from outside, each with unit, source, year and confidence |
| `src/engine` | formulas, no text and no screen code |
| `src/components/form`, `result`, `charts`, `drawings` | screens |
| `src/locales` | all text, English and Arabic |

## Routes

| Route | File | Access |
|---|---|---|
| `/` | `pages/Landing.jsx` | public |
| `/calculator` | `pages/Calculator.jsx` | public |
| `/system-design` | `pages/SystemDesign.jsx` | public; `?d=` opens a shared design |
| `/report` | `pages/Report.jsx` | public; printable, saved as PDF by the browser |
| `/sun-path` | `pages/SunPath.jsx` | public |
| `/methodology` | `pages/Methodology.jsx` | public; formulas, constants with sources, validation, limits |
| `/engineers` | `pages/Engineers.jsx` | public |
| `/products` | `pages/Products.jsx` | public |
| `/updates` (also `/waitlist`) | `pages/Updates.jsx` | public |
| `/privacy`, `/terms` | `pages/Legal.jsx` | public |
| `/login` | `pages/Auth.jsx` | public |
| `/dashboard` | `pages/Dashboard.jsx` | signed in |
| `/admin/*` | `pages/Admin.jsx`, `pages/admin/*` | admin; the database rules are the real protection |

Any other address shows `pages/NotFound.jsx`.

## Look and loading

- `src/styles/global.css` holds every colour, text size, gap and corner as a CSS variable. The report page swaps them for a set made for white paper.
- `src/App.jsx` loads each page, and Supabase, only when needed. `src/i18n.js` loads only the language in use.
- Fonts (Inter, Cairo) and icons (lucide-react) come from npm packages and are served by the site itself.
- The landing page example is a saved result, `src/data/example.json`. After changing the engine or its data run `npx vite-node scripts/build-example.mjs`; a test fails while it is out of date.
- `vercel.json` sends every address to the app except `/assets` and `/data`, so a missing file gives a real 404.

## Database (`supabase/`)

| File | Purpose |
|---|---|
| `migrations/*.sql` | build the database from empty, in order |
| `DIAGNOSE_LIVE.sql` | only reads: shows how a real database is set up, with the expected result beside each block |
| `REPAIR_LIVE.sql` | brings an older database in line with the migrations, without deleting rows. Made by `node scripts/build-repair.mjs` from `repair/` and `migrations/` |
| `tests/` | run with `npm test` on PGlite, a Postgres in memory: access rules, the repair, both server functions |

| Table | Written by | Read by |
|---|---|---|
| `profiles` | sign-up trigger; the owner may change name, picture and country | owner, admin |
| `reports` | results page | owner, admin |
| `waitlist` | updates form | admin |
| `review_requests`, `engineer_applications` | design review page | admin; the sender's own requests |
| `engineers` | admin | public, only when checked and agreed |
| `affiliate_clicks` | manufacturer links, without the visitor | admin |
| `error_logs` | error boundary | admin |
| `email_logs` | `send-email` | admin |
| `health_checks` | admin health page | admin |
| `rate_limits` | server functions | server only |

Older databases also have `engineer_profiles`, `engineer_slots`, `bookings`, `settings` and `email_templates`. The site does not use them, and the repair closes them.

Every administrator check goes through `is_admin()`. Roles change only through `admin_update_profile_role()`; a trigger is the second lock.
New tables need their own `grant` lines: since 30 October 2026 Supabase no longer opens them to the API by itself.

## Server functions (`supabase/functions/`)

| Function | Purpose | Settings |
|---|---|---|
| `ai-proxy` | Asks Google Gemini. The instructions are in `prompt.ts` on the server, so a caller cannot replace them. `GET` is a health check that names the part that fails. If the request counter is down, stricter limits are kept in memory | `GEMINI_API_KEY`; optional `GEMINI_MODEL` |
| `send-email` | Two emails through Resend, written from the stored row and logged in `email_logs`. Nothing stored, nothing sent | `RESEND_API_KEY`; optional `EMAIL_FROM` |
| both | Answer only to the site itself and its Vercel previews | optional `SITE_URL`, `ALLOWED_ORIGINS` (for localhost) |

The assistant's answer reaches the page only if every number in it is a fact of the design or a common phrase such as "25 years". Numbers written as words are not noticed.

## Numbers that do not come from the engine

| Place | Source |
|---|---|
| Dashboard and admin pages | the numbers stored with the report |
| `send-email` | the stored report |
