# Solarah revision v3: progress

Read this file first when resuming. Branch: `revision/v3` (from `origin/main` at `2763a84`).
The full brief is `SOLARAH_MASTER_PROMPT.md`, kept on disk but not committed because this repo is public.

## Hard rules
Never push to `main`, merge, run SQL on the live database, or deploy. Push only `revision/v3`, at the end of a stage.

## Status
**Stages 0 to 10 complete.** Pull request: https://github.com/moayedalhabbal-svg/Solarah/pull/2 (not merged). What is left is for Mouayad: `HANDOVER.md`.

### Done
- Uncommitted work saved on local branch `backup/before-v3` (not pushed).
- Source files read; engine baseline saved in `docs/baseline/engine-2763a84.txt`.
- Baseline checks: 25 unit tests pass, build passes (main bundle 1,177 kB, 356 kB gzipped), `npm ci` fails, 5 production vulnerabilities (1 critical, 2 high, 2 moderate).
- Reproduced by running the engine: A1, A2, A3, A6, A7, B1, B2, B3, B9, B12, B13, B14, B16.

- Lockfile repaired; jsPDF 4, React Router 7, i18next 26.7; production audit is clean. Calculator journey and 10-page PDF match the baseline.
- Admin pages made truthful (N1 to N5), checked in a browser with mocked replies.
- ESLint, CI workflow, `docs/ARCHITECTURE.md`, `docs/FINDINGS.md` (status of every fault).
- Baseline screenshots in `docs/baseline/screenshots`.

Stage 1
- Invented engineers, bookings, visitor counts, badges, commissions, prices and revenue estimates removed.
- `/engineers` is now a review request form and a reviewer application form. `/waitlist` redirects to `/updates`. New `/privacy`, `/terms` and 404 pages. All in English and Arabic.
- Forms checked in Chrome with mocked success, database failure, offline and duplicate replies: success shows only when the row was accepted.
- `supabase/migrations/20261224000000_design_reviews.sql` prepared and tested on an in-memory Postgres (17 checks). **Not run on the live database**, so the review forms will show an honest error until Mouayad runs it.
- Site address, contact and social links live in `src/config/site.js`.

Stage 2 (`src/data/`, tested in `src/data/__tests__`)
- `sources.js`: every source once, with URL, year and access date. Records point to it by id.
- Solar: NASA POWER typical year (12 real months picked from 2005 to 2024). 50 cities bundled in `public/data/cities`, live lookup for any other point, nearest city as fallback. Rebuild with `node scripts/build-cities.mjs`.
- Tariffs with real bracket rules, export rules, exchange rates, costs, grid emissions, 4 modules, 11 inverters, 5 batteries, load shapes. `src/engine/bill.js` turns them into bills and reproduces the 12 bills in the Egyptian regulator's statement.
- `docs/validation/pvwatts-reference.json`: PVWatts yields saved before any engine code existed, for Stage 4.

Stage 3, engine (`src/engine/`, tested in `src/engine/__tests__`)
- `computeDesign(inputs, { resource, date, rates, quotes })` returns one frozen result: 8,760-hour simulation, strings from datasheets, inverter and battery choice, cables, roof layout, cash flow, checks, ranges, sensitivity, alternatives.
- Reference cases A to M live in `cases.js`; hand-calculated tests, invariants and two country sweeps pass.
- `docs/validation/global-solar-atlas.json` holds a second yield reference for Stage 4.

Stage 3, screens
- New: 4-step form, one results page at `/system-design` (summary, options, energy, checks, sources with live editing, money, drawings, parts list), printable `/report`, saved designs page. All in English and Arabic.
- Old calculator, PDF generator, diagram, assembly, roadmap and yield chart files deleted, with jsPDF and about 390 unused texts. They are in git at `56c639f` if Stage 5 needs their wording.
- `src/components/__tests__/screens.test.jsx` draws every reference case in both languages and fails on a missing text, NaN, null or undefined.
- Checked in Chrome at 390, 768 and 1440 px, English and Arabic, with Supabase mocked: full form, errors, live price change, share link, broken link, reload, save, reopen, admin pages, 11-page PDF. No label overlaps in any drawing.
- `send-email` accepts any three-letter currency. Until Mouayad deploys it, the "design saved" email is refused for designs not in USD. Saving itself is not affected.

Stage 4
- `VALIDATION.md`, with tables written by `scripts/validation/build.mjs`. `scripts/validation/validation.test.js` fails if the engine and the published numbers differ.
- Sun against NREL SPA: within 0.007° and 4 seconds, 5 places, 4 dates. Yield against pvlib on the same weather: 0 to 3% low in 10 cities.
- Yield against PVWatts misses the 5% target in 5 of 8 cities, because the weather files differ. Performance ratio agrees within 1.1%. Nothing was tuned.
- Sun path page rewritten on the engine's equations: legal clock time with daylight saving, solar noon peak, polar day and night, both languages.
- Sign-in page rewritten in both languages. New: a screen to choose a new password after a reset link (N19).
- `npm run test:e2e`: 36 Playwright tests in Chrome with an imitated Supabase. Also in CI.

Stage 5
- Single-line diagram: dark option, white stays the default. `e2e/drawings.e2e.js` fails if two labels touch or a label is cut, for 5 designs, 2 languages and 3 widths, and again in each exported SVG file. The test was proven by halving the line spacing.
- Report PDF opened with pypdf: no images on any page, text is selectable, so the drawings are vectors.
- New section "From design to working system" on the results page and in the report: safety first (cited to SMA and Trina manuals), then steps by size and country from `src/lib/roadmap.js`. Permit rules only for Egypt, UAE (Dubai), UK and Germany; elsewhere it says to ask the utility.
- Egyptian connection fee corrected from the circular: 4,000 EGP up to 500 kW and 30,000 above, not 7,000 for all. Case G payback 13.0 to 12.2 years.

Stage 6
- Design tokens in `src/styles/global.css`; inline styles removed except those that carry data; smallest text 12 px.
- Landing page shows a real worked example for a Cairo home, the validation table, the sources and the limits. Stock photos and icon cards are gone.
- New `/methodology` in both languages, linked from the menu, results and report. Constants are read from the same records the engine uses.
- Equipment page lists the products the calculator really uses, with datasheet links, instead of a hand-written brand list.
- Admin pages rebuilt (about 1,250 lines to 690). Fixed there: a failed error-log query was shown as "No recent errors", and another user's reports could stay on screen.
- Pages, Supabase and languages load on demand: first download 98 kB gzipped, from 356 kB.
- Lighthouse 12.8 on the local production build, database blocked: landing 92 phone, 100 desktop; calculator 93 phone, 100 desktop; accessibility, best practice and SEO 100. The local server does not compress files, so these are not flattering. Not measured on Vercel.
- `e2e/access.e2e.js`: axe (WCAG 2.1 A and AA), 12 px minimum and no raw text keys on 13 pages in 2 languages and 10 admin pages, at 390 and 1440 px, plus keyboard paths. `e2e/outage.e2e.js`: weather data, assistant and saved designs down. No test with a real screen reader was made.

Stage 7
- Every page, note and message is in Arabic. Data notes are in `src/locales/notes.ar.json`; a test fails when a note has no Arabic or its numbers differ.
- Formulas on `/methodology` use symbols only, explained in both languages.
- `docs/ARABIC_GLOSSARY.md`: one term for each idea, and what Mouayad should proofread. No Arabic speaker has checked the texts yet.
- Left in Latin letters on purpose: product and source names, standards, currency codes, the logo. Admin pages are English only.
- Right to left checked on every page in screenshots; charts, diagrams and formulas are not mirrored.

Stage 8
- `e2e/report.e2e.js` prints cases A, C, F and H (off grid) in both modes, half in Arabic, and fails if any value on the results page is missing from the report. The PDFs stay in `test-results/reports`.
- All 110 pages were turned into images and looked at. Found and fixed: black paper margins (caused by the dark colour scheme), 0.000000000000356 kWh to the grid, headings and table heads left alone at the end of a page, reversed page numbers and ranges in Arabic, 920 V in the diagram and 921 V in the parts list, 13 notes still in English.
- Page 1 is the summary with place, type of system and mode. Pages are numbered. Some pages are half empty because tables are kept whole.

Stage 9. Nothing was run on the live database and nothing was deployed.
- `schema.sql` replaced by four migrations that build an empty database. `DIAGNOSE_LIVE.sql` (10 blocks, only reads) and `REPAIR_LIVE.sql` (one transaction, safe twice, keeps every row) are ready. The repair must be compared with the output of the diagnosis first.
- Tested on PGlite, because Docker is not installed: 66 access tests, and 11 tests that repair a faulty old database and compare it with a new one. PGlite is not the full Supabase stack.
- `ai-proxy`: instructions moved to the server, limits in memory when the table is missing, localhost only through `ALLOWED_ORIGINS`, health check, model `gemini-3.6-flash` (3.5 already routes to it). `send-email`: writes only about stored rows and logs each email. 38 tests run the real code of both functions.
- The assistant names its author under each answer and holds back numbers it cannot check. Tested in the browser in both languages.
- The live Gemini and Resend services were not called.

Stage 10
- The whole source was read again as a reviewer. Six faults found and fixed: N25 to N30 in `docs/FINDINGS.md`.
- Walked through as a homeowner in Cairo, a hotel manager in Dubai, an engineer in Berlin and an Arabic speaker on a phone, with screenshots of every public page.
- `e2e/forms.e2e.js` added: the three public forms had only been checked by hand before.
- Vite 8 and Vitest 5: the test tools had 6 known vulnerabilities, now none. First download 96 kB gzipped.
- README, `HANDOVER.md`, `CHANGELOG_ENGINEERING.md` and `docs/SETUP.md` written. Nine outdated documents removed; they are in git before this commit.
- For the changelog the old engine was run again on cases A to M.

### Next
- Nothing for a new session, unless Mouayad asks. The first likely request is to compare the ten diagnosis files with `REPAIR_LIVE.sql` (HANDOVER.md, step 3).

## Decisions
- The master prompt stays out of git: the repo is public and the prompt describes live database weaknesses.
- The Stage 9 migrations replace `supabase/RUN_THIS_ORDER.sql`, which exists only on `audit/v2`.

- Removed the unused `vercel` and `supabase` npm packages. `npx supabase ...` still works and downloads the tool on demand.
- ESLint stays on 9 because the React plugins are used in versions tested with it.
- Browser checks block or mock Supabase, so the live database is never touched.

- Booking was removed, not repaired: it needs real engineers with calendars, and there are none. The old tables stay in the database.
- Product links are counted without a user id. The equipment page now lists the datasheet library.
- The calculator shows required sizes instead of invented model names until Stage 3 picks real models.
- Invented engineers are hidden by the migration, not deleted, because old bookings may refer to them.

- NASA POWER is used instead of PVGIS: PVGIS is offline until 4 January 2027 and does not allow calls from a web page. NASA allows both and needs no key.
- Egyptian household rates use 0.98, 1.15, 1.73, 2.14, 2.41 and 2.74 EGP, not the newspaper set in the brief (0.87, 1.06, 1.74, 2.18, 2.35, 2.89). Only the first set reproduces the bills printed by the regulator. Crossing 200, 650 or 1,000 kWh reprices every unit.
- No verified tariff: Australia, India, Kenya, UAE industry, Morocco and Canada and South Africa industry. The user types a price. Kenya's only document found is a proposal, not an approved tariff.
- Costs are whole-system price ranges. No current source for a split by component was found, so none is shown. Real quotes go in `src/data/installerQuotes.js` and replace the ranges once there are three.
- Factories have no default consumption, because no source supports one. The user gives a bill or meter data.

- One results page at `/system-design`; `/calculator` is only the form. The PDF becomes a print page at `/report` that uses the same components and the browser's own "Save as PDF", because jsPDF cannot reliably mix Arabic with numbers. jsPDF will be removed.
- lucide-react is the one icon set. Arabic text uses Western digits, to match bills and datasheets.
- Share links carry the answers without the name; meter data becomes 12 monthly totals. Saved reports keep the answers and are recalculated when opened.
- Money is in real terms: 25 years, 7% real discount rate, no price rise, 0.5% panel ageing a year. All four can be changed in expert mode.
- The engine does not suggest PV below 1.8 kWp, nor a battery above 90 kW of site size, where the library has no suitable product.
- Appliance wattages and the "air conditioning only on days averaging 22 °C or more" rule are UNVERIFIED planning values.
- Yield compared with PVWatts: performance ratio agrees within about 1%. Annual differences come from the weather data, so no formula was changed.

- No assembly illustrations: none could be drawn or licensed that match a specific product, so the brief's other option (remove them) was taken. Torque and clearance values point to the maker's manual.
- Diagram symbols are simplified blocks and the title block says so; they are not claimed to be IEC 60617.

- Fonts are served by the site (`@fontsource-variable/inter`, `@fontsource-variable/cairo`): no visitor address goes to Google, versions are pinned. `@axe-core/playwright` was added for the accessibility test only.
- Admin pages are in English only: Mouayad is the only user.
- "Roughly breaks even" is said when the gain is under 1% of the price, because the inputs are far less certain than that.

- PGlite is a new development dependency (27 MB, not in the website). It lets `npm test` and CI check who may read and write what.
- Old tables for bookings and settings are closed, not deleted. Existing engineers become hidden until an administrator ticks both boxes.
- Emails are in English only. An Arabic version is a possible next step.
- The new site and the new functions belong together: the old site cannot use the new `ai-proxy`, and the new site cannot use the old one.

## Data to check again
- DEWA pages refuse automated reading; the Dubai steps come from search results that quote DEWA's own pages. Read the page by hand once.
- Saudi rates change on 1 January 2027 (already in the data). UK cap changes every three months. Exchange rates are from 24 December 2026.
- German feed-in after 31 December 2026, Dutch payment from 2027, Jordanian export price: not confirmed, so counted as zero.

## Open questions for Mouayad
- Which contact email address do you control for the site?
- Which of the LinkedIn, Instagram, X and TikTok accounts are really yours?
