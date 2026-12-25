import { expect, test } from './site.js'

const PAGES = ['/', '/calculator', '/calculator?step=use', '/sun-path', '/methodology', '/engineers', '/products', '/login', '/updates', '/privacy', '/terms', '/no-such-page', '/system-design', '/report']
const SIZES = [390, 768, 1440]

for (const lang of ['en', 'ar']) {
  test.describe(lang, () => {
    test.use({ lang })
    for (const path of PAGES) {
      test(`${path} has a heading and never scrolls sideways`, async ({ page }) => {
        await page.goto(path)
        await expect(page.locator('h1').first()).toBeVisible()
        for (const width of SIZES) {
          await page.setViewportSize({ width, height: 900 })
          expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width} px`).toBeLessThanOrEqual(0)
        }
      })
    }
  })
}
