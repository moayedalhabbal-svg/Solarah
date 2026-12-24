// Sends two kinds of email through Resend, and only about something the database really holds:
//   { type: 'waitlist_welcome', to }  after an address was added to the updates list
//   { type: 'report_saved' }          after a signed-in user saved their first design
// The text is made from the stored row, so the caller cannot choose what an email says.
import { asServer, clientIp, corsHeaders, enforceRateLimits, hasOnlyKeys, isAllowedOrigin, isRecord, jsonResponse, siteUrl } from '../_shared/security.ts'

// Resend's own test sender. It delivers only to the owner of the Resend account until a domain is
// verified there. After that, set EMAIL_FROM, for example: Solarah <hello@your-domain>
const from = () => Deno.env.get('EMAIL_FROM') || 'Solarah <onboarding@resend.dev>'

const NAVY = '#0B1F3A'
const AMBER = '#F5A623'
const GRAY = '#94A3B8'

interface Email { type: string; to: string; subject: string; html: string }

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const isEmail = (value: unknown): value is string => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const number = (value: number, digits = 1) => value.toLocaleString('en-GB', { maximumFractionDigits: digits })

function page(name: string | null, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:${NAVY};color:#FFFFFF;font:15px/1.6 -apple-system,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;">
    <p style="font-size:22px;font-weight:700;margin:0 0 24px;">Solar<span style="color:${AMBER};">ah</span></p>
    <p>Hello${name ? ` ${escapeHtml(name)}` : ''},</p>
    ${body}
  </div>
</body>
</html>`
}
const link = (path: string, text: string) => `<a href="${siteUrl()}${path}" style="color:${AMBER};">${text}</a>`

// ── The two emails. Each gives null when there is nothing stored to write about. ─────────────
async function welcome(to: string): Promise<Email | null> {
  const hourAgo = new Date(Date.now() - 3600000).toISOString()
  const query = new URLSearchParams({ select: 'name', email: `eq.${to}`, joined_at: `gte.${hourAgo}` })
  const [row] = await (await asServer(`waitlist?${query}`)).json()
  return row ? {
    type: 'waitlist_welcome', to, subject: 'You will hear about Solarah updates',
    html: page(row.name, `
    <p>Your email address is saved. We will write only when there is a major update.</p>
    <p>Solarah is already live and free to use: ${link('/calculator', 'open the calculator')}.</p>
    <p style="color:${GRAY};font-size:12px;">You received this because this address was entered on ${siteUrl()}. If that was not you, ignore this email.</p>`),
  } : null
}

async function firstReport(user: { id: string; email: string }): Promise<Email | null> {
  const query = new URLSearchParams({ select: 'system_kw,battery_kwh,system_cost,payback_years,currency,profiles(full_name)', user_id: `eq.${user.id}`, limit: '2' })
  const rows = await (await asServer(`reports?${query}`)).json()
  if (rows.length !== 1) return null
  const [r] = rows
  const facts = [
    ['Solar panels', r.system_kw == null ? null : `${number(r.system_kw)} kWp`],
    ['Battery', r.battery_kwh ? `${number(r.battery_kwh)} kWh` : 'None'],
    ['Estimated price', r.system_cost == null ? null : `${r.currency} ${number(r.system_cost, 0)}`],
    ['Estimated payback', r.payback_years == null ? 'Not repaid within the years studied' : `${number(r.payback_years)} years`],
  ].filter(([, value]) => value !== null)
  return {
    type: 'report_saved', to: user.email, subject: 'Your solar design is saved',
    html: page(r.profiles?.full_name, `
    <p>Your design is saved in your Solarah account.</p>
    <table cellpadding="6" style="margin:16px 0;border-collapse:collapse;color:#FFFFFF;">
      ${facts.map(([name, value]) => `<tr><td style="color:${GRAY};padding-right:24px;">${name}</td><td>${escapeHtml(value)}</td></tr>`).join('\n      ')}
    </table>
    <p>These are first estimates. Have a qualified person check the design and your site before you buy anything.</p>
    <p>${link('/dashboard', 'Open your saved designs')}</p>`),
  }
}

async function signedInUser(req: Request): Promise<{ id: string; email: string } | null> {
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { apikey: req.headers.get('apikey') ?? '', Authorization: req.headers.get('authorization') ?? '' },
    signal: AbortSignal.timeout(5000),
  })
  const user = response.ok ? await response.json() : null
  return typeof user?.id === 'string' && isEmail(user.email) ? { id: user.id, email: user.email } : null
}

/** The admin page shows this log. A problem with the log must not turn a sent email into a failure. */
async function log(email: Email, status: 'sent' | 'failed') {
  await asServer('email_logs', {
    method: 'POST', headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ recipient_email: email.to, email_type: email.type, subject: email.subject, status }),
  }).catch(error => console.error('The email was not logged:', error))
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') || ''
  if (!isAllowedOrigin(origin)) return new Response('Forbidden', { status: 403 })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) })
  const reply = (body: Record<string, unknown>, status = 200, headers = {}) => jsonResponse(body, status, origin, headers)
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)

  try {
    const body = await req.json().catch(() => null)
    const isWelcome = isRecord(body) && body.type === 'waitlist_welcome' && hasOnlyKeys(body, ['type', 'to']) && isEmail(body.to)
    const isReport = isRecord(body) && body.type === 'report_saved' && hasOnlyKeys(body, ['type'])
    if (!isWelcome && !isReport) return reply({ error: 'Invalid request' }, 400)

    const user = isReport ? await signedInUser(req) : null
    if (isReport && !user) return reply({ error: 'Please sign in' }, 401)
    const to = user?.email ?? body.to as string

    // Without a working counter nothing is sent: an email may go to somebody else's address.
    const ip = clientIp(req)
    const limit = await enforceRateLimits([
      { scope: 'send-email:ip-minute', subject: ip, windowSeconds: 60, limit: 10 },
      { scope: 'send-email:ip-day', subject: ip, windowSeconds: 86400, limit: 100 },
      { scope: 'send-email:recipient-day', subject: to.toLowerCase(), windowSeconds: 86400, limit: 3 },
    ])
    if (!limit.allowed) return reply({ error: 'Too many emails. Please try again later.' }, 429, { 'Retry-After': String(limit.retryAfter) })

    const email = user ? await firstReport(user) : await welcome(to)
    if (!email) return reply({ error: 'There is nothing new to write about' }, 404)

    const key = Deno.env.get('RESEND_API_KEY')
    if (!key) throw new Error('RESEND_API_KEY is not set')
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from: from(), to: email.to, subject: email.subject, html: email.html }),
      signal: AbortSignal.timeout(10000),
    }).catch(error => { console.error('Resend could not be reached:', error); return null })
    await log(email, sent?.ok ? 'sent' : 'failed')
    if (!sent?.ok) {
      if (sent) console.error('Resend refused the email:', sent.status, await sent.text())
      return reply({ error: 'The email was not sent' }, 502)
    }
    return reply({ sent: true })
  } catch (error) {
    console.error('The email request failed:', error)
    return reply({ error: 'The email was not sent' }, 500)
  }
})
