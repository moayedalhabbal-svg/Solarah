# Findings register

Every fault found in the version before this revision (commit `2763a84`), what became of it, and how that is proved.
IDs A to F come from the revision brief, N items were found on the way. Paths under "Proof" are tests that run with `npm test` or
`npm run test:e2e`, unless something else is said.

## From the brief

| ID | Fault | State | Commit | Proof |
|---|---|---|---|---|
| A1 to A3 | Shade, place, tilt and direction changed nothing | fixed | `56c639f` | `pv.test.js`, cases A, K, D |
| A4 | Floor area was asked for and ignored | fixed | `56c639f` | `design.test.js`, hotel journey |
| A5 | The bill of a business or factory was ignored | fixed | `56c639f` | `load.test.js` |
| A6 | Latitude 0 was read as 30 | fixed | `56c639f` | case J |
| A7 | A price of 0 gave an invented design | fixed | `56c639f` | `design.test.js`: an error is shown |
| B1, B2 | Strings that could destroy the inverter, panel values that did not fit together | fixed | `2f9872e`, `56c639f` | `strings.test.js`, case M |
| B3, B4 | Wrong current for three phases, the same cables for every size | fixed | `56c639f` | `electrical.test.js` |
| B5, B6 | Meter in the wrong place, missing protection in the diagram | fixed | `9bcf330`, `6f8cf6b` | `drawings.e2e.js` |
| B7 | Dangerous advice to check for 0 V after opening the isolator | fixed | `9bcf330`, `431e979` | `roadmap.test.js`, sources beside the text |
| B8, B9, B11 | Inverter larger than the panels, invented products, phases that did not match | fixed | `56c639f` | `design.test.js` |
| B10 | Wrong product data | fixed | `2f9872e` | each product links to its datasheet, `data.test.js` |
| B12 to B14 | Not the best option first, battery of a fixed size, two different battery results | fixed | `56c639f` | `design.test.js`, `dispatch.test.js` |
| B15 | An "AI score" that was not AI | removed | `9bcf330` | `claims.test.js` |
| B16, B18 | Implausible factory loads, invented monthly shape | fixed | `2f9872e`, `56c639f` | `load.test.js` |
| B17, B19 to B21 | Losses not explained, costs left out, one price for a region, cost logic twice | fixed | `2f9872e`, `56c639f` | `finance.test.js`, `bill.test.js` |
| C1 to C7 | Wrong sun height, times that were not clock times, ":60" minutes, a copied and wrongly named method | fixed | `4d26096` | `sun.test.js`, `localDay.test.js`, compared with NREL SPA in `VALIDATION.md` |
| D1 to D3 | Booking that failed, or confirmed what was not saved | removed; replaced by a stored request | `cc0e081` | `forms.e2e.js` |
| D4, D5 | Share link failed on Arabic and trusted any numbers | fixed | `9bcf330` | `answers.test.js`, shared design journeys |
| D6 | Saved reports lost the AI text | fixed: AI text is no longer part of a report | `9bcf330` | reopened design journey |
| D7, D10 | `npm ci` failed, 5 known vulnerabilities in the website | fixed | `2f1b49f` | CI; `npm audit` gives 0, test tools included |
| D8 | No 404, privacy or terms page | fixed; the legal texts are drafts | `cc0e081` | `access.e2e.js` |
| D9 | One download of 1.2 MB | fixed: 96 kB compressed plus one language | `e71dccf` | build output |
| D11 | Survey marked as done, "4 weeks" for every size | fixed | `431e979` | `roadmap.test.js` |
| E1, E2, E4 to E8 | Invented engineers, visitors, badges and partners, wrong AI name, a domain that is not ours | removed | `cc0e081` | `claims.test.js` |
| E3 | "Real data for your exact coordinates" | made true, and worded more carefully | `2f9872e`, `9bcf330` | `data.test.js` |
| F | Database errors and an assistant that answered nobody | **partly fixed**: ready and tested, not yet live | `073cfa0`, `c41abe9` | `access.test.js`, `repair.test.js`, `functions.test.js`; steps in `HANDOVER.md` |

## Found on the way

| ID | Fault | State | Commit |
|---|---|---|---|
| N1 | Two admin forms for bulk email reported success and sent nothing; one logged a false "sent" | removed | `222a7bf` |
| N2 | "Clear waitlist" and "Reset clicks" failed and reported success | fixed, checked with imitated replies only | `222a7bf` |
| N3 | Admin settings and email templates were saved and never read | removed | `222a7bf` |
| N4 | Admin health always showed "Connected & Fast" | fixed | `222a7bf` |
| N5 | CSV files broke on commas and let public text run as a formula | fixed, `csv.test.js` | `222a7bf` |
| N6 | Most admin pages hid database errors | fixed | `cc0e081`, `e71dccf` |
| N7 | Every page was wider than a 768 px screen | fixed, measured at seven widths | `cc0e081` |
| N8 | Assembly photos did not show the step beside them | removed | `9bcf330` |
| N9 | The PDF had a fake QR code and the same technical data for every inverter | removed | `9bcf330` |
| N10 | Sent emails were never logged | fixed in code, not yet live | `c41abe9` |
| N11, N14, N21 | The database script could not build an empty database and lacked parts that the site uses | fixed, `access.test.js` | `073cfa0` |
| N12 | Booking needed free times that nobody had entered | removed | `cc0e081` |
| N13 | The admin overview showed invented trends and income | removed | `cc0e081` |
| N15 | Visitors without an account could never join the updates list | fixed, `access.test.js` | `cc0e081` |
| N16 | Text from the calculator was labelled as AI | fixed, `assistant.e2e.js` | `c41abe9` |
| N17 | The PDF could not print all characters | fixed: the browser prints it, `report.e2e.js` | `9bcf330`, `67fb745` |
| N18 | Emails come from Resend's test address, so they are not expected to reach other people | **open**: needs a domain | – |
| N19 | "Forgot password" had no page to type a new one | fixed, `journeys.e2e.js` | `516ef71` |
| N20 | "Delete profile" left an account that could never save again | removed | `073cfa0` |
| N22 | Anyone could use the AI function as a general chatbot | fixed in code, not yet live, `functions.test.js` | `c41abe9` |
| N23 | The "design saved" email repeated any numbers the browser sent | fixed in code, not yet live, `functions.test.js` | `c41abe9` |
| N24 | An image request to an AI model that no longer exists | removed | `c41abe9` |

## Found in the final review of the new version

| ID | Fault | State | Commit |
|---|---|---|---|
| N25 | The automatic tilt assumed that panels face the equator, even when the user said otherwise | fixed, `pv.test.js` | `0a440e1` |
| N26 | The automatic tilt could be 0°, where rain does not clean the glass | fixed: at least 10°, `pv.test.js` | `0a440e1` |
| N27 | Values typed in expert mode still counted after switching to simple | fixed, `answers.test.js` | `0a440e1` |
| N28 | "We suggest…" introduced designs that lose money | fixed | `cb4533e` |
| N29 | Signing in from a shared design lost it, and "Back" did nothing on a report opened from a link | fixed, `journeys.e2e.js` | `b64efee` |
| N30 | Admin lists are cut at 1,000 rows without saying so | fixed: the page says it | `b64efee` |
