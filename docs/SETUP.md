# Setting up Solarah from nothing

This is for a **new** copy with its own Supabase project. If you want to bring the existing public site up to version 3,
follow [HANDOVER.md](../HANDOVER.md) instead.

The calculator, the report and the sun path work without Supabase. You need it only for accounts, saved designs,
the forms, the assistant and emails.

## 1. The website on your computer

```bash
git clone https://github.com/moayedalhabbal-svg/Solarah.git
cd Solarah
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173. Without real values in `.env`, everything that needs an account shows an error message.

## 2. Supabase

1. Create a project at [supabase.com](https://supabase.com). Keep the database password in a password manager.
2. Copy the project URL and the anon (or publishable) key from **Project Settings, API keys** into `.env`.
3. Open the **SQL Editor**. Run the four files in `supabase/migrations/` one after the other, in the order of their names.
4. Run block 1 of `supabase/DIAGNOSE_LIVE.sql`. Every line should say `ok`.
5. Under **Authentication, URL Configuration**, set the Site URL to the address of your website, and add these redirect URLs:
   `https://your-site/dashboard`, `https://your-site/login`, `http://localhost:5173/dashboard`, `http://localhost:5173/login`.
6. Create your account on the website, then make yourself an administrator with the SQL in HANDOVER.md, step 5.

## 3. Assistant and emails

| Setting | Needed for | Where it comes from |
|---|---|---|
| `GEMINI_API_KEY` | the assistant | [Google AI Studio](https://aistudio.google.com) |
| `GEMINI_MODEL` | optional | the model name; without it `gemini-3.6-flash` |
| `RESEND_API_KEY` | emails | [Resend](https://resend.com), API Keys |
| `EMAIL_FROM` | emails to anyone but yourself | for example `Solarah <hello@your-domain>`, on a domain you verified in Resend |
| `SITE_URL` | optional | the address of the website, if it is not the one in `src/config/site.js` |
| `ALLOWED_ORIGINS` | testing on your computer | `http://localhost:5173` |

Enter them in the Supabase dashboard under **Edge Functions, Secrets**, not in a file. Then:

```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase functions deploy ai-proxy send-email --use-api
```

The project ref is the short code in your project URL. `--use-api` means that Docker is not needed.

The functions answer only to your own website. Change `SITE_URL` in `src/config/site.js` and the preview address in
`supabase/functions/_shared/security.ts` if you use another address.

### A domain for emails

`onboarding@resend.dev` is Resend's address for tests, so other people should not be expected to receive emails from it. Add your domain at
[resend.com/domains](https://resend.com/domains), copy the DNS records it shows to the place where you bought the domain, wait
until it says verified, and set `EMAIL_FROM`.

## 4. Sign in with Google (optional)

1. In Supabase open **Authentication, Providers, Google** and copy the callback URL. It ends in `/auth/v1/callback`.
2. In the [Google Auth Platform console](https://console.cloud.google.com/auth/clients) create an OAuth client of type **Web application**.
3. Under **Authorized JavaScript origins** add the address of your website, and `http://localhost:5173` for testing.
4. Under **Authorized redirect URIs** add the callback URL from step 1.
5. Copy the client ID and the client secret into the Google page in Supabase and switch the provider on.
6. Test it: press "Continue with Google" on `/login`. You should arrive at "Your saved designs".

## 5. Publishing

The site is built for [Vercel](https://vercel.com): import the GitHub repository and add the two `VITE_` values under
**Settings, Environment Variables**. Every push to `main` is then published, and every other branch gets its own preview address.
