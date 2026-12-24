# Publishing version 3, step by step

Version 3 is finished on the branch `revision/v3`, but it is **not live**. Nothing was run on your database, no server function was deployed and
nothing was merged. This guide is for you, Mouayad. It assumes no experience with databases.

## What changed

- **New calculation.** Real weather, real products, real prices, hour by hour. Results are often less flattering, and better founded.
- **False claims removed.** The invented engineers, visitor numbers, badges and commissions are gone, and so is the booking that saved nothing.
- **New pages.** Results, printable report, method, design review, privacy, terms. Everything in English and Arabic.
- **Database and assistant.** Scripts that repair the access rules, and safer versions of the two server functions.

Case by case: [CHANGELOG_ENGINEERING.md](CHANGELOG_ENGINEERING.md). Every fault and its state: [docs/FINDINGS.md](docs/FINDINGS.md).

## The order matters

```text
1 look → 2 back up → 3 diagnose → 4 repair → 5 administrator → 6 functions → 7 merge → 8 check
```

Do steps 6, 7 and 8 on the same day. The old website cannot use the new assistant and the new website cannot use the old one, so between 6 and 7
the assistant does not answer on the public site. The calculator works all the time.

**Stop at any step that does not give the expected result.** Up to step 6 nothing changes for visitors except that the old booking page stops working,
which never saved a guest's booking anyway.

You need: the Terminal app, your Supabase login and your database password. If you lost the password, you can set a new one in Supabase
under **Database, Settings**.

---

## 1. Look at the preview

Open the pull request on GitHub and press the preview link from Vercel. Design a system for your own home, in English and in Arabic. You may have to sign in to Vercel.

The preview uses the real database, so forms and saving can fail until step 4 is done. That is expected.

**Undo:** nothing to undo.

## 2. Back up the database

1. In Supabase, open your project and press **Connect** at the top. Choose **Session pooler** and copy the connection string.
2. Delete the part `:[YOUR-PASSWORD]` from it, so that the password is not stored in your Terminal history. It then looks like
   `postgresql://postgres.abcdefgh@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`.
3. In the Terminal, with your own string between the quotes:

```bash
mkdir -p ~/solarah-backup
/opt/homebrew/opt/libpq/bin/pg_dump "PASTE-THE-STRING-HERE" --schema=public --no-owner --file ~/solarah-backup/before-v3.sql
```

It asks for the database password. Nothing appears while you type it.

**Check:** `ls -lh ~/solarah-backup` shows a file that is not 0 bytes, and `grep -c "CREATE TABLE" ~/solarah-backup/before-v3.sql` prints a number above 0.

Keep this file **outside** the project folder. The repository is public and the file contains people's names and email addresses.

**Undo:** nothing to undo. This step only reads.

## 3. Diagnose

`supabase/DIAGNOSE_LIVE.sql` has 10 blocks and only reads.

1. Open **SQL Editor** in Supabase and paste the whole file.
2. Select block 1 with the mouse and press **Run**. Export the result as `block-1.csv` into `~/solarah-backup`.
3. Do the same for blocks 2 to 10, one at a time.

**Check:** you have 10 files. In block 1, lines marked `MISSING` or `PROBLEM` are what the repair is for.

**Now have it reviewed.** The repair was written without seeing your live database. Start a Claude session in this project and say:
"Compare the ten files in ~/solarah-backup with supabase/REPAIR_LIVE.sql and tell me if anything needs to change. Do not run any SQL."
Look yourself for a table you do not recognise in block 2 and for an administrator who is not you in block 10.

**Undo:** nothing to undo.

## 4. Repair

Only after steps 2 and 3.

1. Open a **new** query in the SQL Editor.
2. Paste the whole of `supabase/REPAIR_LIVE.sql` and press **Run**. Supabase may warn that the query changes things. That is right.

**Check:** the last line says `REPAIR FINISHED`. Run block 1 of the diagnosis again: every line says `ok`.

If you see an error instead, nothing was changed, because the script works all or nothing. Copy the error text and ask for help. Do not run parts of the
script on their own.

All engineers are hidden after this step. They were invented examples.

**Undo:** the repair deletes no rows. It replaces the access rules, and your backup file holds the old ones. Do not put them back on the live site: they are the
fault that was repaired. If something misbehaves, keep the site as it is and ask for a correction. If data is ever lost, the backup can be loaded into a new,
empty Supabase project to recover it.

## 5. Make yourself the administrator

Find your user ID under **Authentication, Users**. Run this in the SQL Editor with your own ID:

```sql
update public.profiles set role = 'admin' where id = 'YOUR-USER-ID';
select id, full_name, role from public.profiles where role = 'admin';
```

**Check:** the result shows exactly one row, and it is you.

**Undo:** the same command with `'user'` in place of `'admin'`.

## 6. Deploy the two server functions

**Secrets.** In Supabase open **Edge Functions, Secrets**. You need `GEMINI_API_KEY` and `RESEND_API_KEY`. If they are already listed, leave them. All
other settings are optional and described in [docs/SETUP.md](docs/SETUP.md).

**Deploy.** In the Terminal, in the project folder:

```bash
git switch revision/v3
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase functions deploy ai-proxy send-email --use-api
```

The project ref is the short code in your Supabase address: `https://THIS-PART.supabase.co`.

**Check:** open the preview from step 1, sign in, go to `/admin/health` and press **Test the AI assistant**. It says that the rate-limit store and the model
work. If it fails, the message names the part that is wrong.

**Undo:** deploy the old versions again from a separate folder:

```bash
git worktree add ../solarah-old 2763a84
cd ../solarah-old
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase functions deploy ai-proxy send-email --use-api
```

## 7. Merge

1. On GitHub, open the pull request. The checks must be green.
2. Press **Merge pull request**, then **Confirm merge**. Choose "Create a merge commit" if you are asked.

Vercel now publishes the site by itself.

**Check:** in Vercel the newest deployment is marked **Production** and **Ready**.

**Undo, fast:** in Vercel, open the project and press **Instant Rollback** on the production deployment. Choose the one before. After a rollback Vercel
stops publishing new versions by itself until you undo the rollback there.

**Undo, permanent:** on GitHub, press **Revert** on the merged pull request and merge the new pull request that it makes. In both cases also undo step 6, so
that the assistant fits the old site.

## 8. Check the live site

| Do this | Expect |
|---|---|
| Open the site on your phone and design a home | A result with sources, in both languages |
| Create a new account with a second email address | A confirmation email, then you can sign in |
| Save a design, then open "Dashboard" | It is in the list and opens again |
| With the second account, open `/admin` | "This page is for administrators" |
| Send a review request without signing in | A reference number, and the request under `/admin/reviews` |
| Ask the assistant "What is payback?" | An answer with "Google Gemini" under it |
| `/admin/health` | Every test passes |

Delete the test account in Supabase under **Authentication, Users**. That deletes its designs too.

If the confirmation or reset email leads to the wrong place, check **Authentication, URL Configuration** in Supabase. The Site URL must be
`https://solarah-five.vercel.app`, and the redirect URLs must include `https://solarah-five.vercel.app/dashboard` and `https://solarah-five.vercel.app/login`.

---

## Afterwards, when you have time

| What | Where | Why |
|---|---|---|
| A contact address that you control | `CONTACT_EMAIL` in `src/config/site.js` | The privacy page says that none is published yet |
| Your real social accounts | `SOCIAL_LINKS` in the same file | The old links were removed because nobody had confirmed them |
| A domain for emails | [docs/SETUP.md](docs/SETUP.md), section 3 | Until then, do not expect emails to reach anyone but you |
| Real installer quotes from Egypt | `src/data/installerQuotes.js` | Three quotes for one sector replace the published range. This improves the payback more than anything else |
| The DEWA page on solar connections | [dewa.gov.ae](https://www.dewa.gov.ae) | It could not be read by a program, so the Dubai steps rest on search results |

## What still needs a human

**You**
- Read the Arabic once. Start with the list in [docs/ARABIC_GLOSSARY.md](docs/ARABIC_GLOSSARY.md).
- Try the site with a screen reader (VoiceOver: Command + F5). Only automatic checks were made.

**A qualified PV engineer**, before anyone relies on a design
- String, cable, fuse and breaker rules in `src/engine/strings.js` and `src/engine/cables.js`, and the single-line diagram.
- The planning values marked "unverified": shade, battery life, appliance power, voltage-drop targets.
- One finished design compared with a real one, best with a year of measured production.
- The safety section on the results page.

**A lawyer**
- The privacy page and the terms. Both are drafts and say so.

## Data that gets old

| What | When |
|---|---|
| Saudi prices | New rates start on 1 January 2027 and are already included |
| UK price cap | Every three months |
| Egyptian prices | After each announcement, last in August 2026 |
| Exchange rates | They are from 24 December 2026, in `src/data/currency.js` |
| Export payments in Germany, the Netherlands and Jordan for 2027 | Not confirmed, so they count as zero |

After changing a number in `src/data`, run `npx vite-node scripts/build-example.mjs` and `npm test`.
