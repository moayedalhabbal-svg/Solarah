# Findings register

IDs A to F come from the revision brief. N items were found during Stage 0.
"Reproduced" means run and observed. "Read" means confirmed in the source only.

| ID | Result at baseline | Status |
|---|---|---|
| A1, A2, A3, A4, A6, A7 | Reproduced | open, Stage 3 |
| A5 | Read | open, Stage 3 |
| B1, B2, B3, B9, B12, B13, B14, B16 | Reproduced | open, Stages 2, 3 and 5 |
| B4, B5, B6, B7, B8, B11, B15, B17, B18, B19, B20, B21 | Read | open, Stages 2, 3 and 5 |
| B10 | Not yet checked against datasheets | open, Stage 2 |
| C1, C4 | Reproduced: Sydney 0.0° (true 79.6°), 24 distinct ":60" times | open, Stage 4 |
| C2, C3, C5, C6, C7 | Read | open, Stage 4 |
| D1, D2, D3, D5, D6, D8, D9, D11 | Read | open |
| D4 | Reproduced for Arabic, curly quote and long dash | open, Stage 3 |
| D7 | Reproduced | fixed: `npm ci` works in a clean folder |
| D10 | Reproduced: 5 production vulnerabilities | fixed: 0 |
| E1 to E8 | Read | open, Stage 1 |
| F | Not reproduced: the live database was not contacted | open, Stage 9 |

## New findings

| ID | Finding | Status |
|---|---|---|
| N1 | Two admin bulk-email forms reported success and sent nothing; one logged a fake "sent" row | fixed |
| N2 | "Clear waitlist" and "Reset clicks" used an invalid query, ignored the error and reported success | fixed, checked with mocked replies only |
| N3 | Admin settings and email templates were saved but never read by anything | fixed: removed |
| N4 | Admin health always showed "Connected & Fast" | fixed |
| N5 | CSV exports broke on commas and allowed spreadsheet formulas from public input | fixed |
| N6 | Overview, Users, Engineers, Reports, Bookings and Affiliates admin pages hide database errors | open, Stage 6 |
| N7 | Every page overflows sideways at 768 px: 199 px in English, 276 px in Arabic | open, Stage 6 |
| N8 | Assembly photos do not match their steps (power lines, abstract art, an EV charger) | open, Stage 5 |
| N9 | The PDF prints a fake QR code and fixed specifications such as "Max DC input 1000V" for every inverter | open, Stage 8 |
| N10 | `send-email` never writes to `email_logs`, so the admin log is always empty | open, Stage 9 |
| N11 | `schema.sql` lacks `rate_limits`, `consume_rate_limit()` and `admin_update_profile_role()`, which the code calls | open, Stage 9 |
| N12 | A signed-in booking requires a free `engineer_slots` row, but none are seeded | open, Stage 1 |
