// ════════════════════════════════════════════════════════════════════════
// SOLARAH — Email Notification Service (Supabase Edge Function)
// ════════════════════════════════════════════════════════════════════════
// Sends transactional emails via Resend. Handles 2 email types:
//   1. waitlist_welcome — after someone signs up for product updates
//   2. report_saved     — after a user saves their first report
// ════════════════════════════════════════════════════════════════════════

import {
  clientIp,
  corsHeaders,
  enforceRateLimits,
  isAllowedOrigin,
  jsonResponse,
} from '../_shared/security.ts'

const RESEND_URL = 'https://api.resend.com/emails'
const EMAIL_TYPES = new Set([
  'waitlist_welcome',
  'report_saved',
])

// Using Resend default sender (no custom domain)
const FROM_EMAIL = 'Solarah <onboarding@resend.dev>'

// Keep the default the same as SITE_URL in src/config/site.js.
const SITE_URL = Deno.env.get('SITE_URL') || 'https://solarah-five.vercel.app'

// ── Brand colors ───────────────────────────────────────────────────────
const NAVY = '#0B1F3A'
const AMBER = '#F5A623'
const WHITE = '#FFFFFF'
const GRAY = '#94A3B8'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!)
}

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string'
    && value.trim().length > 0
    && value.length <= maxLength
    && !/[\u0000-\u001f\u007f]/.test(value)
}

function isEmail(value: unknown): value is string {
  return typeof value === 'string'
    && value.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key))
}

function validateData(type: string, value: unknown): value is Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Record<string, unknown>

  if (type === 'waitlist_welcome') {
    return hasOnlyKeys(data, ['name']) && isText(data.name, 100)
  }
  if (type === 'report_saved') {
    return hasOnlyKeys(data, ['name', 'systemKW', 'batteryKWh', 'cost', 'payback', 'currency'])
      && isText(data.name, 100)
      && isFiniteNonNegative(data.systemKW)
      && isFiniteNonNegative(data.batteryKWh)
      && isFiniteNonNegative(data.cost)
      && (data.payback === null || isFiniteNonNegative(data.payback))
      && typeof data.currency === 'string' && /^[A-Z]{3}$/.test(data.currency)
  }
  return false
}

async function authenticatedUser(req: Request): Promise<{ id: string; email: string } | null> {
  const authorization = req.headers.get('authorization') || ''
  if (!/^Bearer\s+\S+$/i.test(authorization)) return null

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !anonKey) throw new Error('Supabase auth configuration is unavailable')

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: authorization },
  })
  if (!response.ok) return null
  const user = await response.json()
  if (typeof user?.id !== 'string' || !isEmail(user.email)) return null

  return { id: user.id, email: user.email }
}

// ── Shared email wrapper ───────────────────────────────────────────────
function emailWrap(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:${NAVY};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${NAVY};padding:40px 20px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:12px;overflow:hidden;">
        <!-- Header -->
        <tr><td style="padding:28px 32px 20px;border-bottom:1px solid rgba(255,255,255,0.06);">
          <span style="font-size:22px;font-weight:700;color:${WHITE};">Solar</span><span style="font-size:22px;font-weight:700;color:${AMBER};">ah</span>
          <span style="float:right;font-size:11px;color:${GRAY};margin-top:8px;">${title}</span>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:28px 32px;color:${WHITE};font-size:14px;line-height:1.7;">
          ${bodyHtml}
        </td></tr>
        <!-- Footer -->
        <tr><td style="padding:20px 32px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
          <span style="font-size:11px;color:${GRAY};">© ${new Date().getFullYear()} Solarah — Your solar system, designed for you.</span>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// ── Email templates ────────────────────────────────────────────────────

function waitlistWelcome(data: { name: string }): { subject: string; html: string } {
  return {
    subject: 'You will hear about Solarah updates',
    html: emailWrap('Updates', `
      <p style="font-size:18px;font-weight:600;color:${AMBER};margin:0 0 16px;">Hello ${escapeHtml(data.name)},</p>
      <p>Your email address is saved. We will write only when there is a major update.</p>
      <p>Solarah is already live and free to use: <a href="${SITE_URL}/calculator" style="color:${AMBER};">open the calculator</a>.</p>
      <p style="color:${GRAY};font-size:12px;margin-top:24px;">You received this because this address was entered on ${SITE_URL}. If that was not you, ignore this email.</p>
    `)
  }
}

function reportSaved(data: {
  name: string; systemKW: number; batteryKWh: number;
  cost: number; payback: number | null; currency: string;
}): { subject: string; html: string } {
  return {
    subject: `Your ${data.systemKW} kWp solar design is saved`,
    html: emailWrap('Report Saved', `
      <p style="font-size:18px;font-weight:600;color:${AMBER};margin:0 0 16px;">Hello ${escapeHtml(data.name)},</p>
      <p>Your solar system design has been saved to your Solarah account.</p>
      <table width="100%" cellpadding="8" cellspacing="0" style="margin:16px 0;border:1px solid rgba(255,255,255,0.08);border-radius:8px;">
        <tr><td style="color:${GRAY};font-size:12px;width:140px;">System Size</td><td style="color:${WHITE};font-weight:600;">${data.systemKW} kWp</td></tr>
        <tr><td style="color:${GRAY};font-size:12px;">Battery</td><td style="color:${WHITE};">${data.batteryKWh} kWh</td></tr>
        <tr><td style="color:${GRAY};font-size:12px;">Estimated Cost</td><td style="color:${WHITE};">${data.currency} ${data.cost.toLocaleString()}</td></tr>
        <tr><td style="color:${GRAY};font-size:12px;">Payback Period</td><td style="color:#27AE60;font-weight:600;">${data.payback == null ? 'Not recovered within 25 years at current assumptions' : `${data.payback} years`}</td></tr>
      </table>
      <p>These are estimates. Have a qualified person check the design and your site before you buy anything.</p>
      <p><a href="${SITE_URL}/dashboard" style="color:${AMBER};">Open your saved designs</a></p>
    `)
  }
}

// ── Main handler ───────────────────────────────────────────────────────

async function waitlistEntryExists(email: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) throw new Error('Supabase service configuration is unavailable')
  const url = new URL(`${supabaseUrl}/rest/v1/waitlist`)
  url.searchParams.set('select', 'id')
  url.searchParams.set('email', `eq.${email}`)
  const response = await fetch(url, {
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
  })
  if (!response.ok) throw new Error('Could not verify waitlist recipient')
  const rows = await response.json()
  return Array.isArray(rows) && rows.length === 1
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') || ''

  if (!isAllowedOrigin(origin)) return new Response('Forbidden', { status: 403 })

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(origin) })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, origin)
  }

  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400, origin)
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse({ error: 'Request body must be an object' }, 400, origin)
    }
    const request = body as Record<string, unknown>
    if (!hasOnlyKeys(request, ['type', 'to', 'data'])
      || typeof request.type !== 'string'
      || !EMAIL_TYPES.has(request.type)
      || !isEmail(request.to)
      || !validateData(request.type, request.data)) {
      return jsonResponse({ error: 'Invalid email request' }, 400, origin)
    }

    const { type, to, data } = request as {
      type: string
      to: string
      data: Record<string, any>
    }
    let principal: { id: string; email: string } | null = null
    if (type !== 'waitlist_welcome') {
      principal = await authenticatedUser(req)
      if (!principal) return jsonResponse({ error: 'Authentication required' }, 401, origin)
      if (to.toLowerCase() !== principal.email.toLowerCase()) {
        return jsonResponse({ error: 'Recipient must match the authenticated account' }, 403, origin)
      }
    } else if (!await waitlistEntryExists(to)) {
      return jsonResponse({ error: 'Recipient is not registered on the waitlist' }, 403, origin)
    }

    const rateLimit = await enforceRateLimits([
      { scope: 'send-email:ip-minute', subject: clientIp(req), windowSeconds: 60, limit: 10 },
      { scope: 'send-email:ip-day', subject: clientIp(req), windowSeconds: 86400, limit: 100 },
      { scope: 'send-email:recipient-minute', subject: to.toLowerCase(), windowSeconds: 60, limit: 5 },
      { scope: 'send-email:recipient-day', subject: to.toLowerCase(), windowSeconds: 86400, limit: 20 },
    ])
    if (!rateLimit.allowed) {
      return jsonResponse(
        { error: 'Email rate limit exceeded. Please retry later.' },
        429,
        origin,
        { 'Retry-After': String(rateLimit.retryAfter) },
      )
    }

    const resendKey = Deno.env.get('RESEND_API_KEY')
    if (!resendKey) {
      console.error('RESEND_API_KEY is not configured')
      return jsonResponse({ error: 'Email service is not configured' }, 500, origin)
    }

    // Build the email based on type
    let subject = ''
    let html = ''
    const emailsToSend: Array<{ to: string; subject: string; html: string }> = []

    switch (type) {
      case 'waitlist_welcome': {
        const email = waitlistWelcome(data)
        emailsToSend.push({ to, subject: email.subject, html: email.html })
        break
      }
      case 'report_saved': {
        const email = reportSaved(data)
        emailsToSend.push({ to, subject: email.subject, html: email.html })
        break
      }
      default:
        return new Response(
          JSON.stringify({ error: `Unknown email type: ${type}` }),
          { status: 400, headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' } }
        )
    }

    // Send all emails
    const results = []
    for (const email of emailsToSend) {
      const resendBody: Record<string, unknown> = {
        from: FROM_EMAIL,
        to: email.to,
        subject: email.subject,
        html: email.html,
      }

      const res = await fetch(RESEND_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${resendKey}`,
        },
        body: JSON.stringify(resendBody),
      })

      const result = await res.json()
      results.push({ to: email.to, status: res.status, id: result.id || null })

      if (!res.ok) {
        console.error('Resend request failed with status:', res.status)
        return jsonResponse({ error: 'Email delivery failed' }, 502, origin)
      }
    }

    return new Response(
      JSON.stringify({ success: true, emails: results }),
      { headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' } }
    )

  } catch (err) {
    console.error('Send-email request failed:', err instanceof Error ? err.name : 'UnknownError')
    return jsonResponse({ error: 'Email service request failed' }, 500, origin)
  }
})
