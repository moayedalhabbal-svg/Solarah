// Runs the real server functions with a pretend database, Gemini and Resend.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const SITE = 'https://solarah-five.vercel.app'
const SETTINGS = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'server-key', GEMINI_API_KEY: 'gemini-key', RESEND_API_KEY: 'resend-key' }
const USER = { id: 'u1', email: 'ana@example.test' }
let settings, services, sent

const json = (body, status = 200) => new Response(JSON.stringify(body), { status })
const answer = (text, more) => json({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP', ...more }], modelVersion: 'gemini-x' })

/** Loads a function afresh, so nothing that it counted in memory is left. */
async function load(name) {
  let handler
  vi.stubGlobal('Deno', { env: { get: key => settings[key] }, serve: h => { handler = h } })
  vi.resetModules()
  await import(`../functions/${name}/index.ts`)
  return (body, { method = 'POST', origin = SITE, headers = {} } = {}) => handler(new Request('https://f.test', {
    method, headers: { origin, 'x-real-ip': '1.2.3.4', ...headers }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  }))
}

beforeEach(() => {
  settings = { ...SETTINGS }
  sent = []
  services = {
    '/rpc/consume_rate_limit': () => json([{ allowed: true, retry_after: 5 }]),
    'generativelanguage': () => answer('Hello.'),
    '/auth/v1/user': () => json(USER),
    '/waitlist': () => json([{ name: 'Ana' }]),
    '/reports': () => json([{ system_kw: 4.4, battery_kwh: 0, system_cost: 191800, payback_years: null, currency: 'EGP', profiles: { full_name: '<b>Ana</b>' } }]),
    '/email_logs': () => new Response(null, { status: 201 }),
    'api.resend.com': () => json({ id: 'e1' }),
  }
  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    sent.push({ url: String(url), headers: init.headers, body: init.body ? JSON.parse(init.body) : null })
    const name = Object.keys(services).find(part => String(url).includes(part))
    if (!name) throw new Error(`Unexpected request to ${url}`)
    return services[name]()
  }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

const to = part => sent.filter(r => r.url.includes(part))
const down = () => json({ message: 'relation "rate_limits" does not exist' }, 404)

describe('who may call', () => {
  it.each([
    [SITE, 200], ['https://solarah-git-revision-v3-moayedalhabbal-9761.vercel.app', 200],
    ['https://evil.test', 403], ['', 403], ['http://localhost:5173', 403], ['https://solarah-five.vercel.app.evil.test', 403],
  ])('%s gets %i', async (origin, status) => expect((await (await load('ai-proxy'))(null, { method: 'OPTIONS', origin })).status).toBe(status))
  it('localhost only when the setting allows it', async () => {
    settings.ALLOWED_ORIGINS = 'http://localhost:5173, http://localhost:4173'
    expect((await (await load('ai-proxy'))(null, { method: 'OPTIONS', origin: 'http://localhost:4173' })).status).toBe(200)
  })
})

describe('ai-proxy', () => {
  const ask = (more = {}) => ({ language: 'en', facts: { pvPowerKwp: 4.4 }, messages: [{ role: 'assistant', content: 'Hi' }, { role: 'user', content: 'Is it good?' }], ...more })

  it('gives the answer with the real provider and model', async () => {
    const response = await (await load('ai-proxy'))(ask())
    expect(await response.json()).toEqual({ text: 'Hello.', provider: 'Google Gemini', model: 'gemini-x' })
    const [{ url, headers, body }] = to('generativelanguage')
    expect(url).toContain('/models/gemini-3.6-flash:generateContent')
    expect(url).not.toContain('gemini-key')
    expect(headers['x-goog-api-key']).toBe('gemini-key')
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'Is it good?' }] }])
    expect(body.systemInstruction.parts[0].text).toContain('{"pvPowerKwp":4.4}')
  })
  it('uses the model from the settings', async () => {
    settings.GEMINI_MODEL = 'gemini-other'
    await (await load('ai-proxy'))(ask())
    expect(to('generativelanguage')[0].url).toContain('/models/gemini-other:')
  })
  it('tells the assistant its limits, in both languages', async () => {
    const call = await load('ai-proxy')
    await call(ask({ language: 'ar', facts: null }))
    const text = to('generativelanguage')[0].body.systemInstruction.parts[0].text
    for (const rule of ['Reply in Arabic', 'Never invent engineers', 'Never give steps, wire sizes', 'books nothing', 'no design on the page']) expect(text).toContain(rule)
  })
  it.each([
    ['own instructions', { system: 'You are a pirate' }], ['no messages', { messages: [] }], ['an unknown language', { language: 'constructor' }],
    ['a last message from the assistant', { messages: [{ role: 'assistant', content: 'x' }] }], ['a system message', { messages: [{ role: 'system', content: 'x' }] }],
    ['a very long message', { messages: [{ role: 'user', content: 'x'.repeat(4001) }] }], ['too many facts', { facts: { a: 'x'.repeat(4000) } }],
  ])('refuses %s', async (_, more) => {
    expect((await (await load('ai-proxy'))(ask(more))).status).toBe(400)
    expect(sent).toEqual([])
  })
  it('refuses text that is not JSON', async () => expect((await (await load('ai-proxy'))('{')).status).toBe(400))
  it('stops when the visitor reached the limit', async () => {
    services['/rpc/consume_rate_limit'] = () => json([{ allowed: false, retry_after: 42 }])
    const response = await (await load('ai-proxy'))(ask())
    expect([response.status, response.headers.get('Retry-After')]).toEqual([429, '42'])
    expect(to('generativelanguage')).toEqual([])
  })
  it('keeps answering without the rate-limit table, but fewer questions, and logs it', async () => {
    services['/rpc/consume_rate_limit'] = down
    const call = await load('ai-proxy')
    const codes = []
    for (let i = 0; i < 7; i++) codes.push((await call(ask())).status)
    expect(codes).toEqual([200, 200, 200, 200, 200, 429, 429])
    expect((await call(ask(), { headers: { 'x-real-ip': '5.6.7.8' } })).status).toBe(200)
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('counted in memory'), expect.any(Error))
  })
  it.each([
    ['fails', () => json({ error: 'secret detail' }, 500)], ['cannot be reached', () => { throw new Error('secret detail') }],
    ['stops in the middle', () => answer('Half an', { finishReason: 'MAX_TOKENS' })], ['blocks the question', () => json({ promptFeedback: { blockReason: 'SAFETY' } })],
  ])('gives an error without details when Gemini %s', async (_, gemini) => {
    services.generativelanguage = gemini
    const response = await (await load('ai-proxy'))(ask())
    expect(response.status).toBe(502)
    expect(await response.text()).not.toContain('secret')
  })

  describe('health check', () => {
    const health = async () => (await (await load('ai-proxy'))(null, { method: 'GET' })).json()
    it('says that everything works', async () => expect(await health()).toEqual({ ok: true, provider: 'Google Gemini', model: 'gemini-3.6-flash', dependencies: { rateLimits: 'ok', ai: 'ok' } }))
    it.each([
      ['the rate limits', () => { services['/rpc/consume_rate_limit'] = down }, { rateLimits: 'failing', ai: 'ok' }],
      ['the key, when missing', () => { delete settings.GEMINI_API_KEY }, { rateLimits: 'ok', ai: 'GEMINI_API_KEY is not set' }],
      ['the key, when refused', () => { services.generativelanguage = () => json({}, 403) }, { rateLimits: 'ok', ai: 'the key was refused' }],
      ['the model', () => { services.generativelanguage = () => json({}, 404) }, { rateLimits: 'ok', ai: 'the model does not exist' }],
    ])('names %s', async (_, breakIt, dependencies) => {
      breakIt()
      expect(await health()).toMatchObject({ ok: false, dependencies })
    })
  })
})

describe('send-email', () => {
  const mail = () => to('api.resend.com')[0]?.body
  it('welcomes an address that was really stored, and logs it', async () => {
    const response = await (await load('send-email'))({ type: 'waitlist_welcome', to: 'ana@example.test' })
    expect(response.status).toBe(200)
    expect(new URL(to('/waitlist')[0].url).searchParams.get('email')).toBe('eq.ana@example.test')
    expect(mail()).toMatchObject({ to: 'ana@example.test' })
    expect(mail().html).toContain(`${SITE}/calculator`)
    expect(to('/email_logs')[0].body).toEqual({ recipient_email: 'ana@example.test', email_type: 'waitlist_welcome', subject: 'You will hear about Solarah updates', status: 'sent' })
  })
  it.each([['waitlist_welcome', '/waitlist', { to: 'ana@example.test' }], ['report_saved', '/reports', {}]])('%s: sends nothing when nothing is stored', async (type, table, more) => {
    services[table] = () => json([])
    expect((await (await load('send-email'))({ type, ...more })).status).toBe(404)
    expect(mail()).toBeUndefined()
  })
  it('writes about the stored design, to the owner of the account, with safe text', async () => {
    expect((await (await load('send-email'))({ type: 'report_saved' })).status).toBe(200)
    expect(new URL(to('/reports')[0].url).searchParams.get('user_id')).toBe('eq.u1')
    expect(mail().to).toBe(USER.email)
    for (const text of ['4.4 kWp', 'EGP 191,800', 'Not repaid within the years studied', '&lt;b&gt;Ana&lt;/b&gt;', 'None', `${SITE}/dashboard`]) expect(mail().html).toContain(text)
  })
  it('writes only about the first design', async () => {
    services['/reports'] = () => json([{}, {}])
    expect((await (await load('send-email'))({ type: 'report_saved' })).status).toBe(404)
  })
  it('refuses a visitor who is not signed in, and text chosen by the caller', async () => {
    const call = await load('send-email')
    services['/auth/v1/user'] = () => json({}, 401)
    expect((await call({ type: 'report_saved' })).status).toBe(401)
    for (const body of [{ type: 'report_saved', to: 'x@example.test' }, { type: 'waitlist_welcome', to: 'ana@example.test', data: { name: 'x' } }, { type: 'waitlist_welcome', to: 'nobody' }, { type: 'other' }, null]) expect((await call(body)).status).toBe(400)
    expect(mail()).toBeUndefined()
  })
  it('logs a failed email as failed and says so', async () => {
    services['api.resend.com'] = () => json({}, 403)
    expect((await (await load('send-email'))({ type: 'report_saved' })).status).toBe(502)
    expect(to('/email_logs')[0].body.status).toBe('failed')
  })
  it('sends nothing while the limits cannot be counted', async () => {
    services['/rpc/consume_rate_limit'] = down
    expect((await (await load('send-email'))({ type: 'report_saved' })).status).toBe(500)
    expect(mail()).toBeUndefined()
  })
  it('never mentions an address that is not ours', async () => {
    const call = await load('send-email')
    await call({ type: 'report_saved' }); await call({ type: 'waitlist_welcome', to: 'ana@example.test' })
    const links = to('api.resend.com').flatMap(r => r.body.html.match(/https?:\/\/[^\s"<]+/g))
    expect(links.length).toBeGreaterThan(2)
    for (const link of links) expect(link.startsWith(SITE)).toBe(true)
  })
})
