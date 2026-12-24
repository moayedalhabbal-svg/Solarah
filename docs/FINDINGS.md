# Findings register

IDs A to F come from the revision brief. N items were found during Stage 0.
"Reproduced" means run and observed. "Read" means confirmed in the source only.

| ID | Result at baseline | Status |
|---|---|---|
| A1, A2, A3, A4, A6, A7 | Reproduced | fixed: new engine, tests in `src/engine/__tests__` |
| A5 | Read | fixed: new engine |
| B1, B2, B3, B9, B12, B13, B14, B16 | Reproduced | fixed: strings, currents and products come from real datasheets; the best option is the headline |
| B4, B5, B6, B8, B11, B15, B17, B18, B19, B20, B21 | Read | fixed: new engine, drawing and cash flow; the "AI score" is removed |
| B7 | Read | fixed: safety steps follow SMA's isolation procedure, with sources |
| B10 | Confirmed wrong | fixed: `src/data/equipment.js` is copied from the datasheets it links to |
| C1, C4 | Reproduced: Sydney 0.0° (true 79.6°), 24 distinct ":60" times | fixed: checked against NREL SPA, see `VALIDATION.md` |
| C2, C3, C5, C6, C7 | Read | fixed: legal clock time, one tested sun module, named correctly |
| D1, D2, D3 | Read | fixed: booking removed, replaced by stored review requests |
| D8 | Read | fixed: Privacy, Terms and 404 pages (legal text is a draft) |
| D5 | Read | fixed: links carry answers only and are recalculated |
| D9 | Read | fixed: every page loads on demand, first download 98 kB gzipped plus one language |
| D6 | Read | fixed: AI text is no longer written into reports, so nothing stale can be saved |
| D11 | Read | fixed: roadmap by size and country, nothing pre-marked, permits only where sourced |
| D4 | Reproduced for Arabic, curly quote and long dash | fixed: tested in `answers.test.js` |
| D7 | Reproduced | fixed: `npm ci` works in a clean folder |
| D10 | Reproduced: 5 production vulnerabilities | fixed: 0 |
| E1, E2, E4 to E8 | Read | fixed; `claims.test.js` blocks them from returning |
| E3 | Read | fixed: NASA POWER data for the coordinates |
| F | Reproduced on a local copy only; the live database was not contacted | scripts and functions ready and tested locally. Needs Mouayad: `HANDOVER.md` |

## New findings

| ID | Finding | Status |
|---|---|---|
| N1 | Two admin bulk-email forms reported success and sent nothing; one logged a fake "sent" row | fixed |
| N2 | "Clear waitlist" and "Reset clicks" used an invalid query, ignored the error and reported success | fixed, checked with mocked replies only |
| N3 | Admin settings and email templates were saved but never read by anything | fixed: removed |
| N4 | Admin health always showed "Connected & Fast" | fixed |
| N5 | CSV exports broke on commas and allowed spreadsheet formulas from public input | fixed |
| N6 | Overview, Users, Engineers, Reports, Bookings and Affiliates admin pages hide database errors | fixed, checked with mocked failures |
| N7 | Every page overflows sideways at 768 px: 199 px in English, 276 px in Arabic | fixed: 0 at 390, 768, 1024, 1100, 1101, 1180 and 1440 px |
| N8 | Assembly photos do not match their steps (power lines, abstract art, an EV charger) | fixed: photos and placeholder drawings removed |
| N9 | The PDF prints a fake QR code and fixed specifications such as "Max DC input 1000V" for every inverter | fixed: both removed |
| N10 | `send-email` never writes to `email_logs`, so the admin log is always empty | fixed in code, to be deployed |
| N11 | `schema.sql` lacks `rate_limits`, `consume_rate_limit()` and `admin_update_profile_role()`, which the code calls | fixed: in the migrations |
| N12 | A signed-in booking requires a free `engineer_slots` row, but none are seeded | fixed: booking removed |
| N13 | Admin overview showed invented trends ("12% vs last week") and estimated revenue from no sales | fixed: real counts only |
| N14 | `schema.sql` fails on an empty database: `is_admin()` reads `profiles` before it exists | fixed: the migrations build an empty database, tested |
| N15 | Guests could never join the waitlist: the code read the row back, which the policy refuses. Reproduced on a local Postgres with the repo schema | fixed in code |
| N16 | Text written by the calculator was labelled as AI output whenever the AI was unavailable | fixed: each answer names its author, Google Gemini and the model, or the calculator |
| N17 | The PDF prints "[non-English text omitted]" in place of the degree sign, and long values overlap on the cover | fixed: the report is printed by the browser, so any text works. 110 pages checked by eye |
| N18 | `onboarding@resend.dev` is Resend's test sender, so emails to users are not expected to arrive until a domain is verified | open, needs Mouayad |
| N19 | "Forgot password" sent a link, but no page let the user type a new password | fixed: sign-in page asks for it after the link |
| N20 | "Delete profile" in the admin pages left an account that could never save again | fixed: removed; accounts are deleted in Supabase, which deletes their designs too |
| N21 | The admin pages ask for a report together with its owner's name, but the tables had no link for that | fixed: in the migrations |
| N22 | Anyone could use the AI function as a general chatbot by sending their own instructions | fixed in code, to be deployed |
| N23 | The "design saved" email repeated whatever numbers the browser sent | fixed in code, to be deployed |
| N24 | The image request used an AI model that has been shut down, and nothing called it | fixed: removed |
