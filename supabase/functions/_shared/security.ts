// Shared by the server functions: who may call them, how often, and how they reach the database.

const PREVIEW_ORIGIN_PATTERN = /^https:\/\/solarah-[a-z0-9-]+-moayedalhabbal-9761\.vercel\.app$/

/**
 * Other addresses, such as http://localhost:5173 while developing, are allowed only by the
 * ALLOWED_ORIGINS setting: a list separated by commas.
 */
export function isAllowedOrigin(origin: string): boolean {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map(o => o.trim()).filter(Boolean)
  return origin === siteUrl() || extra.includes(origin) || PREVIEW_ORIGIN_PATTERN.test(origin)
}

/** Keep the default the same as SITE_URL in src/config/site.js. */
export const siteUrl = () => Deno.env.get('SITE_URL') || 'https://solarah-five.vercel.app'

export function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin',
  }
}

export function jsonResponse(body: Record<string, unknown>, status: number, origin: string, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), 'Content-Type': 'application/json', ...extraHeaders } })
}

export function clientIp(req: Request): string {
  return req.headers.get('cf-connecting-ip')?.trim()
    || req.headers.get('x-real-ip')?.trim()
    || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown'
}

export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
export const hasOnlyKeys = (value: Record<string, unknown>, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key))

/** One request to the database with the server's own key, which Supabase provides under one of two names. */
export async function asServer(path: string, init: RequestInit = {}): Promise<Response> {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default
  if (!url || !key) throw new Error('The database address or the server key is not set')
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}`, ...init.headers },
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error(`Database request failed: ${response.status} ${await response.text()}`)
  return response
}

// ── How often one visitor may call ───────────────────────────────────────────
export interface Limit { scope: string; subject: string; windowSeconds: number; limit: number }
export interface LimitResult { allowed: boolean; retryAfter: number }

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function checkRateLimit({ scope, subject, windowSeconds, limit }: Limit): Promise<LimitResult> {
  const start = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds
  const response = await asServer('rpc/consume_rate_limit', {
    method: 'POST',
    body: JSON.stringify({
      p_scope: scope, p_subject_hash: await sha256(subject), p_window_start: new Date(start * 1000).toISOString(),
      p_window_seconds: windowSeconds, p_limit: limit,
    }),
  })
  const result = await response.json()
  const row = Array.isArray(result) ? result[0] : result
  if (typeof row?.allowed !== 'boolean' || !Number.isFinite(Number(row?.retry_after))) throw new Error('The rate limit gave an unexpected answer')
  return { allowed: row.allowed, retryAfter: Math.max(1, Number(row.retry_after)) }
}

// Used only while the database cannot count. Each running copy of the function counts for itself and
// forgets when it stops, so this allows a quarter of the normal number.
const memory = new Map<string, number>()
const MEMORY_SHARE = 4

function checkInMemory({ scope, subject, windowSeconds, limit }: Limit): LimitResult {
  const now = Date.now() / 1000
  const window = Math.floor(now / windowSeconds)
  if (memory.size > 10000) memory.clear()
  const key = `${scope}|${subject}|${window}`
  const used = (memory.get(key) ?? 0) + 1
  memory.set(key, used)
  return { allowed: used <= Math.ceil(limit / MEMORY_SHARE), retryAfter: Math.max(1, Math.ceil((window + 1) * windowSeconds - now)) }
}

/** Stops at the first limit that is reached. With `fallback`, a broken database makes the limits stricter instead of refusing everybody. */
export async function enforceRateLimits(limits: Limit[], { fallback = false } = {}): Promise<LimitResult> {
  for (const limit of limits) {
    let result: LimitResult
    try {
      result = await checkRateLimit(limit)
    } catch (error) {
      if (!fallback) throw error
      console.error('Rate limits are counted in memory, because the database could not count them:', error)
      result = checkInMemory(limit)
    }
    if (!result.allowed) return result
  }
  return { allowed: true, retryAfter: 0 }
}
