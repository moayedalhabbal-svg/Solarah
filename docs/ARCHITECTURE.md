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

## Tables (`supabase/schema.sql`)

| Table | Written by | Read by |
|---|---|---|
| `profiles` | signup trigger | owner, admin |
| `reports` | results page | owner, admin |
| `waitlist` | updates form | admin |
| `engineers`, `engineer_profiles`, `engineer_slots` | admin | public |
| `bookings` | nothing since booking was removed | owner, admin |
| `review_requests`, `engineer_applications` | design review page, once the prepared migration is run | admin |
| `affiliate_clicks` | product links | admin |
| `error_logs` | error boundary | admin |
| `email_logs` | nothing: `send-email` never writes to it | admin |
| `settings`, `email_templates` | nothing after Stage 0 | nothing |
| `health_checks` | admin health page | admin |

`rate_limits` and `consume_rate_limit()` are required by both Edge Functions but are missing from `schema.sql`.
Functions: `is_admin`, `check_is_admin`, `handle_new_user`, `get_waitlist_count`, `book_slot`. The app also calls `admin_update_profile_role`, which is missing from `schema.sql`.

## Edge Functions

| Function | Purpose | Depends on |
|---|---|---|
| `ai-proxy` | Sends chat and image requests to Google Gemini | `GEMINI_API_KEY`, rate-limit table; refuses everything if that check fails |
| `send-email` | Two email types through Resend | `RESEND_API_KEY`, rate-limit table, `waitlist`, `profiles` |

## Numbers that do not come from the engine

| Place | Source |
|---|---|
| `SunPath` | its own sun equations, until Stage 4 |
| Dashboard and admin pages | the numbers stored with the report |
| `send-email` | values posted by the browser |
