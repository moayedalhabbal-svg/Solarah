// The printed report must show the same values as the results page, for four reference cases in both modes.
// The PDFs stay in test-results/reports so that a person can look at them.
import { mkdirSync, writeFileSync } from 'node:fs'
import { CITIES } from '../src/data/cities.js'
import { applianceById } from '../src/data/appliances.js'
import { DEFAULT_ANSWERS, placeFromCity } from '../src/lib/answers.js'
import { expect, openTab, result, test } from './site.js'

const at = id => { const city = CITIES.find(c => c.id === id); return { place: placeFromCity(city), country: city.country } }
const uses = list => list.map(([id, hours]) => ({ id, watts: String(applianceById(id).watts), quantity: '1', hours: String(hours) }))
const energy = perDay => ({ loadMethod: 'energy', kwh: String(perDay * 365 / 12) })
const CASES = {
  A: { ...at('cairo'), loadMethod: 'appliances', appliances: uses([['ac', 8], ['fridge', 24], ['wm', 1], ['tv', 5], ['lights', 8], ['pc', 8]]) },
  C: { ...at('alexandria'), sector: 'industrial', shiftPattern: 'two', ...energy(2400) },
  F: { ...at('mumbai'), sector: 'commercial', businessType: 'mall', ...energy(8000), price: '14.15', roofKnown: true, roofWidth: '40', roofDepth: '25' },
  H: { ...at('aswan'), connection: 'offGrid', loadMethod: 'appliances', appliances: uses([['pump', 6], ['fridge', 24], ['lights', 5]]) },
}
const EXPERT = { A: { battery: 'yes' }, C: { discountRate: '9', dcLength: '60' }, F: { tilt: '10', setback: '1' }, H: { moduleId: 'trina-440' } }

/** Every value cell of each section, including the tables that are folded away on the screen. */
const cells = page => page.locator('main').evaluate(main => {
  const text = el => el.textContent.trim()
  const found = { summary: [...main.querySelectorAll('[data-figures] dd')].map(text) }
  for (const section of main.querySelectorAll('section[id]')) found[section.id] = [...section.querySelectorAll('td, tbody th, dd, li:not(:has(li))')].map(text)
  return found
})

for (const [name, answers] of Object.entries(CASES)) {
  for (const mode of ['simple', 'expert']) {
    // Each case is printed once in each language.
    const lang = (mode === 'simple') === (name === 'A' || name === 'F') ? 'en' : 'ar'
    test.describe(`case ${name}, ${mode}, ${lang}`, () => {
      test.use({ lang })
      test('the report shows what the screen shows', async ({ page, context, t }) => {
        await context.addInitScript(a => localStorage.setItem('solarah-answers', a), JSON.stringify({ ...DEFAULT_ANSWERS, ...answers, ...(mode === 'expert' && { mode, ...EXPERT[name] }), name: `Case ${name}` }))
        await page.goto('/system-design')
        await result(page)
        // The report prints January and July, so show July on the screen too.
        await openTab(page, 'energy')
        await page.locator('#energy select').selectOption('6')
        const screen = await cells(page)
        await page.goto('/report')
        await result(page)
        const paper = await cells(page)
        await expect(page.locator('main')).toContainText(t.form[mode === 'expert' ? 'modeExpert' : 'modeSimple'])
        for (const id of ['options', 'energy', 'checks', 'assumptions', 'money', 'details', 'next']) {
          expect(screen[id].length, id).toBeGreaterThan(3)
          expect(screen[id].filter(value => !paper[id].includes(value)), id).toEqual([])
        }
        const figures = await page.locator('main > dl').last().locator('dd').allInnerTexts()
        expect(figures.length).toBeGreaterThan(4)
        for (const value of figures) expect(screen.summary).toContain(value)
        // A note without an Arabic text is shown in English and marked as English.
        if (lang === 'ar') expect(await page.locator('#assumptions td > span[lang=en]').allInnerTexts()).toEqual([])
        // A dark colour scheme paints the paper margins black.
        await page.emulateMedia({ media: 'print' })
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light')
        mkdirSync('test-results/reports', { recursive: true })
        writeFileSync(`test-results/reports/${name}-${mode}-${lang}.pdf`, await page.pdf({ preferCSSPageSize: true, printBackground: true }))
      })
    })
  }
}
