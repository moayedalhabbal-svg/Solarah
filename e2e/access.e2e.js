// Accessibility rules (WCAG 2.1 A and AA, checked by axe) and the smallest text size, on every page.
import AxeBuilder from '@axe-core/playwright'
import { DEFAULT_ANSWERS, placeFromCity } from '../src/lib/answers.js'
import { readFileSync } from 'node:fs'
import { CITIES } from '../src/data/cities.js'
import { expect, signedIn, test } from './site.js'

const english = JSON.parse(readFileSync(new URL('../src/locales/en.json', import.meta.url), 'utf8'))
const cairo = placeFromCity(CITIES.find(c => c.id === 'cairo'))
const ANSWERS = { ...DEFAULT_ANSWERS, place: cairo, country: 'EG', loadMethod: 'energy', kwh: '900', goal: 'backup', backupKw: '2', backupHours: '4', roofKnown: true, roofWidth: '12', roofDepth: '9' }
const PAGES = ['/', '/calculator', '/calculator?step=place', '/calculator?step=use', '/calculator?step=roof', '/calculator?step=goal', '/system-design#details', '/system-design#money', '/system-design#next', '/system-design#checks', '/system-design', '/report', '/sun-path', '/methodology', '/engineers', '/products', '/login', '/updates', '/privacy', '/no-such-page', '/dashboard']
const ADMIN = ['', '/users', '/engineers', '/reports', '/reviews', '/waitlist', '/products', '/emails', '/health', '/settings'].map(p => `/admin${p}`)
const SMALLEST_PX = 12

const smallText = smallest => [...document.querySelectorAll('body *')]
  .filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length && parseFloat(getComputedStyle(el).fontSize) < smallest)
  .map(el => `${getComputedStyle(el).fontSize} ${el.textContent.trim().slice(0, 40)}`)

// A text key that has no translation is shown as the key itself, for example "result.options.title".
const RAW_KEY = new RegExp(`\\b(${Object.keys(english).join('|')})\\.[a-zA-Z]+(\\.\\w+)*`, 'g')

async function check(page) {
  // The heading is there before the results are, so wait until nothing is loading.
  await expect(page.locator('h1').first()).toBeVisible()
  await expect(page.locator('.page-spinner')).toHaveCount(0)
  expect((await page.locator('body').innerText()).match(RAW_KEY)).toBeNull()
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.html.slice(0, 140)} ${n.any[0]?.message ?? ''}`)), `${width} px`).toEqual([])
    expect(await page.evaluate(smallText, SMALLEST_PX), `${width} px`).toEqual([])
  }
}

for (const lang of ['en', 'ar']) {
  test.describe(lang, () => {
    test.use({ lang })
    for (const path of PAGES) {
      test(`${path} can be read and used by everyone`, async ({ page, context }) => {
        await signedIn(context)
        await context.addInitScript(a => localStorage.setItem('solarah-answers', a), JSON.stringify(ANSWERS))
        await page.goto(path)
        await check(page)
      })
    }
    test('the menu and the assistant work from the keyboard', async ({ page, t }) => {
      await page.setViewportSize({ width: 390, height: 800 })
      await page.goto('/')
      await expect(page.locator('h1')).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('link', { name: t.app.skip })).toBeFocused()
      const menu = page.getByRole('button', { name: t.nav.openMenu })
      await menu.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('navigation', { name: t.nav.menu }).getByRole('link', { name: t.nav.calculator })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(menu).toBeFocused()
      await page.getByRole('button', { name: t.sunora.open }).press('Enter')
      await expect(page.getByRole('region', { name: t.sunora.title })).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(v => v.id)).toEqual([])
    })
  })
}

test.describe('admin', () => {
  test.use({ replies: {
    '/rpc/check_is_admin': [true],
    '/profiles': [[{ id: '22222222-2222-4222-8222-222222222222', full_name: 'Test Person', role: 'user', country: 'Egypt', created_at: '2026-01-02T10:00:00Z', reports: [{ id: 'r1' }] }]],
    '/waitlist': [[{ id: 'w1', name: 'Test Person', email: 'person@example.test', country: 'Egypt', joined_at: '2026-01-02T10:00:00Z' }]],
  } })
  for (const path of ADMIN) {
    test(`${path} can be read and used by everyone`, async ({ page, context }) => {
      await signedIn(context)
      await page.goto(path)
      await check(page)
    })
  }
  test('a user opens in a side panel that Escape closes', async ({ page, context }) => {
    await signedIn(context)
    await page.goto('/admin/users')
    await page.getByRole('button', { name: 'View' }).click()
    await expect(page.getByRole('dialog', { name: 'Test Person' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
})
