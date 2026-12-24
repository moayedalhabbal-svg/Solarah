# Architecture

State of the code at the start of revision v3 (`2763a84`, plus Stage 0 fixes). Updated as stages land.

## Data flow

1. `src/pages/Calculator.jsx` collects inputs in one `state` object (expert or beginner mode).
2. `computeDesign(state)` in `src/lib/calculator.js` returns one frozen design. `src/lib/designConsumers.js` is the named entry point used by every screen.
3. The same page also calls `optimizeArray`, `optimizeBattery`, `energyManagementScore` and `getProducts`. These are separate from the design and can contradict it (A1, B9, B14, B15).
4. The design goes to the results view, `/system-design` (router state or the `?d=` link), the PDF, the AI prompt and the `reports` table.
5. Saved reports are recomputed when `assumptions_version` matches, otherwise the stored numbers are shown.

## Routes

| Route | File | Access |
|---|---|---|
| `/` | `pages/Landing.jsx` | public |
| `/calculator` | `pages/Calculator.jsx` | public |
| `/system-design` | `pages/SystemDesign.jsx` | public, needs a design |
| `/sun-path` | `pages/SunPath.jsx` | public |
| `/engineers` | `pages/Engineers.jsx` | public |
| `/products` | `pages/Products.jsx` | public |
| `/waitlist` | `pages/Waitlist.jsx` | public |
| `/login` | `pages/Auth.jsx` | public |
| `/dashboard` | `pages/Dashboard.jsx` | signed in |
| `/admin/*` | `pages/Admin.jsx`, `pages/admin/*` | admin; the database rules are the real protection |

There is no 404, privacy or terms route (D8).

## Tables (`supabase/schema.sql`)

| Table | Written by | Read by |
|---|---|---|
| `profiles` | signup trigger | owner, admin |
| `reports` | calculator | owner, admin |
| `waitlist` | waitlist form | admin |
| `engineers`, `engineer_profiles`, `engineer_slots` | admin | public |
| `bookings` | engineers page | owner, assigned engineer, admin |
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
| `send-email` | Four email types through Resend | `RESEND_API_KEY`, rate-limit table, `waitlist`, `profiles` |

## Where numbers are shown

| Place | Source of the numbers |
|---|---|
| Calculator results | design, plus the four separate helpers in step 3 |
| `DesignAlternativesTable`, `RoofAreaWarning`, `BatterySizingNote` | design |
| `SystemDiagram` | design, plus its own voltage, current, cable and fuse constants |
| `SystemAssembly` | design, plus its own voltage calculation, torques and clearances |
| `InstallationSteps` | system size from design; durations and payment shares are fixed text |
| `SolarYieldChart` | design, plus made-up monthly weights and its own copy of the sun equations |
| `SunPath` | its own sun equations |
| `pdf.js` | design, plus fixed component specifications |
| `Products` | fixed prices and specifications |
| AI analysis and Sunora | design facts passed in the prompt, then checked |
| Dashboard, admin pages | recomputed or stored reports |
| Landing, waitlist, engineers | fixed text |
| `send-email` | values posted by the browser |
