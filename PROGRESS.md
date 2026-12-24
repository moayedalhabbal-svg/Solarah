# Solarah revision v3: progress

Read this file first when resuming. Branch: `revision/v3` (from `origin/main` at `2763a84`).
The full brief is `SOLARAH_MASTER_PROMPT.md`, kept on disk but not committed because this repo is public.

## Hard rules
Never push to `main`, merge, run SQL on the live database, or deploy. Push only `revision/v3`, at the end of a stage.

## Status
**Stage 0 complete. Current stage: 1**

### Done
- Uncommitted work saved on local branch `backup/before-v3` (not pushed).
- Source files read; engine baseline saved in `docs/baseline/engine-2763a84.txt`.
- Baseline checks: 25 unit tests pass, build passes (main bundle 1,177 kB, 356 kB gzipped), `npm ci` fails, 5 production vulnerabilities (1 critical, 2 high, 2 moderate).
- Reproduced by running the engine: A1, A2, A3, A6, A7, B1, B2, B3, B9, B12, B13, B14, B16.

- Lockfile repaired; jsPDF 4, React Router 7, i18next 26.7; production audit is clean. Calculator journey and 10-page PDF match the baseline.
- Admin pages made truthful (N1 to N5), checked in a browser with mocked replies.
- ESLint, CI workflow, `docs/ARCHITECTURE.md`, `docs/FINDINGS.md` (status of every fault).
- Baseline screenshots in `docs/baseline/screenshots`.

### Next
- Push the branch, then Stage 1: false claims, honest engineers page, waitlist, legal pages, 404, site config.

## Decisions
- The master prompt stays out of git: the repo is public and the prompt describes live database weaknesses.
- `supabase/RUN_THIS_ORDER.sql` exists only on `audit/v2`; Stage 9 migrations will replace it.

- Removed the unused `vercel` and `supabase` npm packages. `npx supabase ...` still works and downloads the tool on demand.
- ESLint stays on 9 because the React plugins are used in versions tested with it.
- Browser checks block or mock Supabase, so the live database is never touched.

## Open questions for Mouayad
- Which contact email address do you control for the site?
- Which of the LinkedIn, Instagram, X and TikTok accounts are really yours?
