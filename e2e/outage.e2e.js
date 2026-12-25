// What people see while a service is down.
import { expect, next, placeStep, result, signedIn, test, fill } from './site.js'

const WEATHER = /\/data\/cities\/|power\.larc\.nasa\.gov/

for (const lang of ['en', 'ar']) {
  test.describe(lang, () => {
    test.use({ lang })
    test.describe('weather data', () => {
      test.use({ expected: 'could not be calculated' })
      test('the design says what went wrong and works on the next try', async ({ page, context, t }) => {
        await context.route(WEATHER, route => route.abort())
        await placeStep(page, t, { city: lang === 'ar' ? 'القاهرة' : 'cairo' })
        await fill(page, t.form.bill, '1500')
        for (let step = 0; step < 3; step++) await next(page)
        await expect(page.getByRole('heading', { name: t.result.cannot })).toBeVisible()
        await context.unroute(WEATHER)
        await page.getByRole('button', { name: t.result.retry }).click()
        await result(page)
      })
    })
    test.describe('assistant', () => {
      test.use({ replies: { '/functions/v1/ai-proxy': [{ error: 'down' }, 503] }, expected: 'The assistant did not answer' })
      test('it says so, and the calculator still opens', async ({ page, t }) => {
        await page.goto('/')
        await page.getByRole('button', { name: t.sunora.open }).click()
        await page.getByRole('button', { name: t.sunora.suggestion1 }).click()
        await expect(page.getByText(t.sunora.errorMsg)).toBeVisible()
        await page.goto('/calculator?step=place')
        await expect(page.locator('form')).toBeVisible()
      })
    })
    test.describe('saved designs', () => {
      test.use({ replies: { '/reports': [{ message: 'down' }, 500] } })
      test('a failure is not shown as an empty list', async ({ page, context, t }) => {
        await signedIn(context)
        await page.goto('/dashboard')
        await expect(page.getByRole('heading', { name: t.dash.failed })).toBeVisible()
        await expect(page.getByText(t.dash.none)).toHaveCount(0)
      })
    })
  })
}
