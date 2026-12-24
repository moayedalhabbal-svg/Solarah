# Solarah revision v3: progress

Read this file first when resuming. Branch: `revision/v3` (from `origin/main` at `2763a84`).
The full brief is `SOLARAH_MASTER_PROMPT.md`, kept on disk but not committed because this repo is public.

## Hard rules
Never push to `main`, merge, run SQL on the live database, or deploy. Push only `revision/v3`, at the end of a stage.

## Status
**Current stage: 0 (baseline and map), in progress**

### Done
- Uncommitted work saved on local branch `backup/before-v3` (not pushed).
- Source files read; engine baseline saved in `docs/baseline/engine-2763a84.txt`.
- Baseline checks: 25 unit tests pass, build passes (main bundle 1,177 kB, 356 kB gzipped), `npm ci` fails, 5 production vulnerabilities (1 critical, 2 high, 2 moderate).
- Reproduced by running the engine: A1, A2, A3, A6, A7, B1, B2, B3, B9, B12, B13, B14, B16.

### In progress
- Repair lockfile, upgrade vulnerable packages.

### Next
- Baseline screenshots, remaining fault reproduction (C, D, E), `docs/ARCHITECTURE.md`.
- ESLint with React hooks rules, GitHub Actions workflow.
- Push branch, then Stage 1.

## Decisions
- The master prompt stays out of git: the repo is public and the prompt describes live database weaknesses.
- `supabase/RUN_THIS_ORDER.sql` exists only on `audit/v2`; Stage 9 migrations will replace it.

## Open questions for Mouayad
- Which contact email address do you control for the site?
- Which of the LinkedIn, Instagram, X and TikTok accounts are really yours?
