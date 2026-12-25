// No two labels may touch, on the page or in the exported file.
import { pathToFileURL } from 'node:url'
import { DEFAULT_ANSWERS, placeFromCity } from '../src/lib/answers.js'
import { CITIES } from '../src/data/cities.js'
import { expect, openTab, result, test } from './site.js'

const site = (city, extra) => {
  const place = placeFromCity(CITIES.find(c => c.id === city))
  return { ...DEFAULT_ANSWERS, place, country: place.country, loadMethod: 'energy', name: 'Test project with a fairly long name', ...extra }
}
const roof = (width, depth) => ({ roofKnown: true, roofWidth: String(width), roofDepth: String(depth) })
const DESIGNS = {
  'grid-tied home': site('cairo', { kwh: '900', ...roof(12, 9) }),
  'hybrid home with backup': site('cairo', { kwh: '900', goal: 'backup', backupKw: '2', backupHours: '4' }),
  'off-grid farm': site('aswan', { kwh: '400', connection: 'offGrid', ...roof(14, 10) }),
  'mall with several inverters': site('mumbai', { sector: 'commercial', businessType: 'mall', kwh: '240000', price: '9', ...roof(50, 20) }),
  'hotel with a transformer': site('dubai', { sector: 'commercial', businessType: 'hotel', kwh: '135000' }),
}

/** Labels that touch each other or leave the drawing. Runs in the page. */
const clashes = svgs => svgs.flatMap(svg => {
  const frame = svg.getBoundingClientRect(), found = []
  const labels = [...svg.querySelectorAll('text')].filter(x => x.textContent.trim()).map(x => [x.textContent, x.getBoundingClientRect()])
  if (labels.length < 3) found.push('almost no labels')
  labels.forEach(([a, r], i) => {
    if (r.left < frame.left - 1 || r.right > frame.right + 1 || r.top < frame.top - 1 || r.bottom > frame.bottom + 1) found.push(`outside: ${a}`)
    for (const [b, q] of labels.slice(i + 1)) if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 3 && q.top < r.bottom - 3) found.push(`${a} / ${b}`)
  })
  return found
})

for (const lang of ['en', 'ar']) {
  test.describe(lang, () => {
    test.use({ lang })
    for (const [name, answers] of Object.entries(DESIGNS)) {
      test(`${name}: labels stay apart`, async ({ page, context, t }, info) => {
        await context.addInitScript(a => localStorage.setItem('solarah-answers', a), JSON.stringify(answers))
        await page.goto('/system-design')
        await result(page)
        await openTab(page, 'connect')
        await page.locator('#details details').evaluateAll(list => list.forEach(x => { x.open = true }))
        const drawings = page.locator('#details svg[role=img]')
        for (const width of [390, 768, 1440]) {
          await page.setViewportSize({ width, height: 900 })
          await expect.poll(() => drawings.evaluateAll(clashes), `${width} px`).toEqual([])
        }
        await page.getByRole('checkbox', { name: t.sld.dark }).check()
        const buttons = page.getByRole('button', { name: t.result.details.downloadSvg })
        expect(await buttons.count()).toBe(await drawings.count())
        for (let i = 0; i < await buttons.count(); i++) {
          const waiting = page.waitForEvent('download')
          await buttons.nth(i).click()
          const file = info.outputPath(`${i}.svg`)
          await (await waiting).saveAs(file)
          const alone = await context.newPage()
          await alone.goto(pathToFileURL(file).href)
          expect(await alone.locator('svg').evaluateAll(clashes)).toEqual([])
          // Drawn with vectors only, and nothing is fetched from elsewhere.
          expect(await alone.locator('image, foreignObject, [href]').count()).toBe(0)
          await alone.screenshot({ path: info.outputPath(`${i}.png`) })
          await alone.close()
        }
      })
    }
  })
}
