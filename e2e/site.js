// A pretend Supabase, plus the steps that several journeys share.
import { readFileSync } from 'node:fs'
import { expect, test as base } from '@playwright/test'

export const words = Object.fromEntries(['en', 'ar'].map(l => [l, JSON.parse(readFileSync(new URL(`../src/locales/${l}.json`, import.meta.url)))]))

export const USER = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'tester@example.test', user_metadata: { full_name: 'Test Person' }, app_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
const part = value => Buffer.from(JSON.stringify(value)).toString('base64url')
export function session() {
  const exp = Math.floor(Date.now() / 1000) + 3600
  return { access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: USER.id, exp, role: 'authenticated' })}.x`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: USER }
}

const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' }

/** Answers every Supabase call and remembers what was written. `answers` replaces a reply by path ending. */
export async function pretendSupabase(context, answers = {}) {
  const store = { reports: [], calls: [] }
  await context.route(/supabase\.co/, route => {
    const request = route.request(), { pathname } = new URL(request.url())
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: HEADERS })
    const reply = (body, status = 200) => route.fulfill({ status, headers: { ...HEADERS, 'content-range': `0-0/${Array.isArray(body) ? body.length : 0}` }, contentType: 'application/json', body: JSON.stringify(body) })
    store.calls.push({ method: request.method(), pathname, body: request.postData() })
    const custom = Object.keys(answers).find(end => pathname.endsWith(end))
    if (custom) return reply(...answers[custom])
    if (pathname.endsWith('/auth/v1/user')) return reply(USER)
    if (pathname.endsWith('/rpc/check_is_admin')) return reply(false)
    if (pathname.endsWith('/reports')) {
      if (request.method() === 'HEAD') return route.fulfill({ status: 200, headers: { ...HEADERS, 'content-range': `0-0/${store.reports.length}` } })
      if (request.method() === 'POST') {
        const row = { id: `r${store.reports.length}`, created_at: new Date().toISOString(), ...request.postDataJSON()[0] }
        store.reports.unshift(row)
        return reply([row], 201)
      }
      return reply(store.reports)
    }
    return reply([])
  })
  return store
}

/** `lang` and `supabase` can be set per test. Any browser error fails the test. */
export const test = base.extend({
  lang: ['en', { option: true }],
  replies: [{}, { option: true }],
  /** Text of the one browser error that a test causes on purpose. */
  expected: ['', { option: true }],
  store: async ({ context, replies }, provide) => provide(await pretendSupabase(context, replies)),
  t: async ({ lang }, provide) => provide(words[lang]),
  page: async ({ page, context, lang, expected, store: _store }, provide) => {
    const problems = []
    page.on('pageerror', e => problems.push(e.message))
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text()) && !(expected && m.text().includes(expected))) problems.push(m.text().slice(0, 300)) })
    await context.addInitScript(l => localStorage.setItem('solarah-lang', l), lang)
    await provide(page)
    expect(problems).toEqual([])
  },
})
export { expect }

export const signedIn = context => context.addInitScript(s => localStorage.setItem('sb-test-project-auth-token', s), JSON.stringify(session()))

const start = text => text.split(/[({]/)[0].trim()
/** Fills one text field by its label, ignoring the unit in brackets. */
export const fill = (page, label, value) => page.getByLabel(start(label)).and(page.locator('input:not([type=radio], [type=checkbox])')).first().fill(value)
export const choose = (page, label) => page.getByRole('radio', { name: label }).first().check()
export const next = page => page.locator('form button[type=submit]').click()

export async function placeStep(page, t, { city, sector, expert }) {
  await page.goto('/calculator')
  await page.getByRole('button', { name: t.form.modes[expert ? 'expert' : 'simple'] }).click()
  if (sector) await choose(page, t.form.sectors[sector])
  await page.getByRole('combobox', { name: t.form.city }).fill(city)
  await page.getByRole('option').first().click()
  await next(page)
  // The words of this step also appear in the next one, so wait until it has really changed.
  await expect(page.getByRole('heading', { name: t.form.stepTitles.use })).toBeVisible()
}

/** Opens one part of the results page. The printed report has no tabs, so there it does nothing. */
export async function openTab(page, id) {
  const tab = page.locator(`#tab-${id}`)
  if (await tab.count()) await tab.click()
}

/** Waits for the result, reads every tab and checks that nothing on it is broken. */
export async function result(page) {
  await page.locator('#details').waitFor({ state: 'attached' })
  let text = await page.locator('main').innerText()
  for (const id of ['connect', 'energy', 'money', 'install', 'checks', 'options']) {
    if (!await page.locator(`#tab-${id}`).count()) continue
    await openTab(page, id)
    text += await page.locator(`#panel-${id}`).innerText()
  }
  expect(text).not.toMatch(/NaN|undefined|Infinity|\bnull\b|\{\{|0\.00000/)
  const wider = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(wider).toBeLessThanOrEqual(0)
  return text
}

/** The headline figures as shown, by label. */
export const figures = page => page.locator('main dl').filter({ has: page.locator('dt') }).evaluateAll(lists => {
  const list = lists.find(l => l.querySelectorAll('dd').length > 5) ?? lists[0]
  return Object.fromEntries([...list.children].map(row => [row.querySelector('dt').innerText.trim(), row.querySelector('dd').innerText.trim()]))
})
