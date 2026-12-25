// The three public forms: a success is shown only when the database kept the row.
import { expect, fill, next, test, USER } from './site.js'

const FORMS = {
  review: { path: '/engineers', table: '/review_requests', async complete(page, t) {
    await fill(page, t.forms.name, 'Test Person')
    await fill(page, t.forms.email, USER.email)
    await page.locator('textarea').first().fill('Is the battery worth its price?')
    await page.getByRole('checkbox').last().check()
  }, saved: t => t.review.savedTitle, failed: t => t.review.notSaved },
  apply: { path: '/engineers', table: '/engineer_applications', async complete(page, t) {
    await page.getByRole('button', { name: t.review.tabApply, exact: true }).click()
    await fill(page, t.forms.name, 'Test Person')
    await fill(page, t.forms.email, USER.email)
    await fill(page, t.forms.country, 'Egypt')
    await fill(page, t.apply.qualification, 'BSc Electrical Engineering')
    await page.getByRole('checkbox').last().check()
  }, saved: t => t.apply.savedTitle, failed: t => t.review.notSaved },
  updates: { path: '/updates', table: '/waitlist', async complete(page, t) {
    await fill(page, t.forms.name, 'Test Person')
    await fill(page, t.forms.email, USER.email)
  }, saved: t => t.updates.savedTitle, failed: t => t.updates.notSaved },
}

for (const [name, form] of Object.entries(FORMS)) {
  test(`${name}: an empty form is not sent, a complete one is stored`, async ({ page, t, store }) => {
    const sent = () => store.calls.filter(c => c.method === 'POST' && c.pathname.endsWith(form.table))
    await page.goto(form.path)
    if (name === 'apply') await page.getByRole('button', { name: t.review.tabApply, exact: true }).click()
    await next(page)
    await expect(page.getByRole('alert')).toBeVisible()
    expect(sent()).toEqual([])
    await form.complete(page, t)
    await next(page)
    await expect(page.getByRole('heading', { name: form.saved(t) })).toBeVisible()
    expect(sent()).toHaveLength(1)
    expect(sent()[0].body).toContain(USER.email)
  })
  test.describe(`${name}, when the database refuses`, () => {
    test.use({ replies: { [form.table]: [{ code: '42501', message: 'refused' }, 403] }, expected: 'was not stored' })
    test('says that nothing was saved', async ({ page, t }) => {
      await page.goto(form.path)
      await form.complete(page, t)
      await next(page)
      await expect(page.getByRole('alert')).toHaveText(form.failed(t))
      await expect(page.getByRole('heading', { name: form.saved(t) })).toHaveCount(0)
    })
  })
}
