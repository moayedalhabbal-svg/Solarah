// The demo calendar and marketplace work, are kept in the browser only, and appear in the account.
import { expect, signedIn, test } from './site.js'

for (const lang of ['en', 'ar']) {
  test.describe(lang, () => {
    test.use({ lang })
    test('a demo call and a demo product show up in the account, and nothing is sent', async ({ page, t, store, context }) => {
      await signedIn(context)
      await page.goto('/engineers')
      await page.getByRole('button', { name: t.demo.book }).nth(1).click()
      await expect(page.getByText(t.demo.bookNote)).toBeVisible()
      await page.getByRole('button', { name: '14:00' }).click()
      await page.getByRole('button', { name: t.demo.tryBooking }).click()
      await expect(page.getByText(t.demo.bookedNote)).toBeVisible()
      await page.goto('/products')
      await page.getByRole('button', { name: t.demo.categories.battery }).click()
      await page.getByRole('button', { name: t.demo.add }).first().click()
      await page.goto('/dashboard')
      await expect(page.getByText(t.demo.bookedNote)).toBeVisible()
      await expect(page.getByText('14:00')).toBeVisible()
      await expect(page.getByText('DemoCell 5')).toBeVisible()
      expect(store.calls.filter(c => c.method === 'POST' && /demo|DemoCell|14:00/i.test(c.body ?? ''))).toEqual([])
    })
  })
}

test('the connection explorer walks from the panels to the grid', async ({ page, t, context }) => {
  const answers = { v: 3, country: 'EG', bill: '1500', place: { name: 'Cairo', nameAr: 'القاهرة', lat: 30.05, lon: 31.25, timeZone: 'Africa/Cairo', country: 'EG' } }
  await context.addInitScript(a => localStorage.setItem('solarah-answers', a), JSON.stringify(answers))
  await page.goto('/system-design#connections')
  const section = page.locator('#connections')
  await expect(section.getByRole('heading', { name: t.sld.array, exact: true })).toBeVisible()
  const forward = section.getByRole('button', { name: t.connect.next })
  while (await forward.isEnabled()) await forward.click()
  await expect(section.getByRole('heading', { name: t.sld.grid, exact: true })).toBeVisible()
  await expect(section.getByText(t.connect.what.grid)).toBeVisible()
})
