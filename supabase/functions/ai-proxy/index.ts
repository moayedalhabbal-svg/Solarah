// Passes a question about solar energy to Google Gemini. The key stays on the server.
//   POST { language, facts, messages }  →  { text, provider, model }
//   GET                                 →  which of the things it depends on work
import { checkRateLimit, clientIp, corsHeaders, enforceRateLimits, hasOnlyKeys, isAllowedOrigin, isRecord, jsonResponse } from '../_shared/security.ts'
import { isLanguage, systemPrompt } from './prompt.ts'

const PROVIDER = 'Google Gemini'
// Checked on 24 December 2026: https://ai.google.dev/gemini-api/docs/deprecations
// Another model can be chosen with the GEMINI_MODEL setting, without changing this file.
const model = () => Deno.env.get('GEMINI_MODEL') || 'gemini-3.6-flash'
const gemini = (path: string, init: RequestInit, seconds: number) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model()}${path}`, {
  ...init,
  headers: { 'Content-Type': 'application/json', 'x-goog-api-key': Deno.env.get('GEMINI_API_KEY')! },
  signal: AbortSignal.timeout(seconds * 1000),
})

const MAX_MESSAGES = 20
const MAX_MESSAGE_CHARS = 4000
const MAX_TOTAL_CHARS = 16000
const MAX_FACTS_CHARS = 3000

interface Question { language: string; facts: Record<string, unknown> | null; messages: Array<{ role: string; content: string }> }

function isQuestion(body: unknown): body is Question {
  if (!isRecord(body) || !hasOnlyKeys(body, ['language', 'facts', 'messages']) || !isLanguage(body.language)) return false
  if (body.facts !== null && !(isRecord(body.facts) && JSON.stringify(body.facts).length <= MAX_FACTS_CHARS)) return false
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) return false
  const good = body.messages.every(m => isRecord(m) && hasOnlyKeys(m, ['role', 'content']) && (m.role === 'user' || m.role === 'assistant')
    && typeof m.content === 'string' && m.content.trim() !== '' && m.content.length <= MAX_MESSAGE_CHARS)
  return good && body.messages.at(-1).role === 'user' && body.messages.reduce((sum: number, m: { content: string }) => sum + m.content.length, 0) <= MAX_TOTAL_CHARS
}

/** Says for each dependency 'ok' or what is wrong, without details that would help an attacker. The log has those. */
async function health(ip: string) {
  const test = async (name: string, work: () => Promise<string>) => {
    try { return await work() } catch (error) { console.error(`Health check, ${name}:`, error); return 'failing' }
  }
  const [rateLimits, ai] = await Promise.all([
    test('rate limits', async () => { await checkRateLimit({ scope: 'ai-proxy:health', subject: ip, windowSeconds: 60, limit: 10 }); return 'ok' }),
    test('Gemini', async () => {
      if (!Deno.env.get('GEMINI_API_KEY')) return 'GEMINI_API_KEY is not set'
      const response = await gemini('', {}, 5)
      if (response.ok) return 'ok'
      console.error('Health check, Gemini:', response.status, await response.text())
      return response.status === 404 ? 'the model does not exist' : [400, 401, 403].includes(response.status) ? 'the key was refused' : 'failing'
    }),
  ])
  return { ok: rateLimits === 'ok' && ai === 'ok', provider: PROVIDER, model: model(), dependencies: { rateLimits, ai } }
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') || ''
  if (!isAllowedOrigin(origin)) return new Response('Forbidden', { status: 403 })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) })
  const reply = (body: Record<string, unknown>, status = 200, headers = {}) => jsonResponse(body, status, origin, headers)
  if (req.method !== 'GET' && req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)

  const question = req.method === 'POST' ? await req.json().catch(() => null) : null
  if (req.method === 'POST' && !isQuestion(question)) return reply({ error: 'Invalid request' }, 400)

  const ip = clientIp(req)
  const limit = await enforceRateLimits([
    { scope: 'ai-proxy:minute', subject: ip, windowSeconds: 60, limit: 20 },
    { scope: 'ai-proxy:day', subject: ip, windowSeconds: 86400, limit: 200 },
  ], { fallback: true })
  if (!limit.allowed) return reply({ error: 'Too many questions. Please try again later.' }, 429, { 'Retry-After': String(limit.retryAfter) })

  if (req.method === 'GET') return reply(await health(ip))

  if (!Deno.env.get('GEMINI_API_KEY')) {
    console.error('GEMINI_API_KEY is not set')
    return reply({ error: 'The assistant is not set up' }, 503)
  }
  try {
    const { language, facts, messages } = question as Question
    const first = messages.findIndex(m => m.role === 'user')  // the greeting on the page is not part of the talk
    const response = await gemini(':generateContent', {
      method: 'POST',
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(language, facts) }] },
        contents: messages.slice(first).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: 4096 },
      }),
    }, 30)
    if (!response.ok) throw new Error(`Gemini answered ${response.status}: ${await response.text()}`)
    const result = await response.json()
    const candidate = result.candidates?.[0]
    const text = (candidate?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? '').join('').trim()
    if (!text || candidate.finishReason !== 'STOP') throw new Error(`Gemini gave no complete answer: ${candidate?.finishReason ?? result.promptFeedback?.blockReason}`)
    return reply({ text, provider: PROVIDER, model: result.modelVersion ?? model() })
  } catch (error) {
    console.error('The question was not answered:', error)
    return reply({ error: 'The assistant could not answer' }, 502)
  }
})
