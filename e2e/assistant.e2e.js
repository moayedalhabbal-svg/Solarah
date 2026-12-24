// The assistant shows who wrote an answer and holds back numbers that it cannot check.
import { expect, next, placeStep, result, signedIn, test, fill } from './site.js'

const says = text => ({ '/functions/v1/ai-proxy': [{ text, provider: 'Google Gemini', model: 'gemini-x' }] })
const chat = (page, t) => page.getByRole('log', { name: t.sunora.title })
async function ask(page, t) {
  await page.getByRole('button', { name: t.sunora.open }).click()
  await page.getByRole('textbox', { name: t.sunora.placeholder }).fill('Hello?')
  await page.getByRole('button', { name: t.sunora.send, exact: true }).click()
}

for (const lang of ['en', 'ar']) {
  test.describe(lang, () => {
    test.use({ lang })
    test.describe('an answer without unknown numbers', () => {
      test.use({ replies: says('Panels turn light into electricity.') })
      test('is shown with its real author, and only the question and the design are sent', async ({ page, t, store }) => {
        await page.goto('/')
        await ask(page, t)
        await expect(chat(page, t)).toContainText('Panels turn light into electricity.')
        await expect(chat(page, t)).toContainText(t.sunora.byAi.replace('{{provider}}', 'Google Gemini').replace('{{model}}', 'gemini-x'))
        const body = JSON.parse(store.calls.find(c => c.pathname.endsWith('/ai-proxy') && c.method === 'POST').body)
        expect(body).toMatchObject({ language: lang, facts: null })
        expect(body.messages.at(-1)).toEqual({ role: 'user', content: 'Hello?' })
      })
    })
    test.describe('an answer with an invented number', () => {
      test.use({ replies: says('It pays back in 3.3 years and costs 777 dollars.') })
      test('is held back when there is no design', async ({ page, t }) => {
        await page.goto('/')
        await ask(page, t)
        await expect(chat(page, t)).toContainText(t.sunora.noNumbers)
        await expect(chat(page, t)).not.toContainText('777')
      })
      test('is replaced by the calculated sentences when there is a design', async ({ page, t }) => {
        await placeStep(page, t, { city: lang === 'ar' ? 'القاهرة' : 'cairo' })
        await fill(page, t.form.bill, '1500')
        for (let step = 0; step < 3; step++) await next(page)
        await result(page)
        await ask(page, t)
        await expect(chat(page, t)).toContainText(t.sunora.safe)
        await expect(chat(page, t)).toContainText(t.sunora.byCalculator)
        await expect(chat(page, t)).not.toContainText('777')
      })
    })
  })
}

test.describe('the admin area', () => {
  const ADMIN = /\/(waitlist|email_logs|error_logs|affiliate_clicks|review_requests|engineer_applications)$/
  test('stays closed to a normal user, and nothing is even asked for', async ({ page, context, store, t }) => {
    await signedIn(context)
    await page.goto('/admin/users')
    await expect(page.getByRole('heading', { name: t.app.deniedTitle })).toBeVisible()
    expect(store.calls.filter(c => ADMIN.test(c.pathname))).toEqual([])
  })
  test('stays closed to a visitor', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/login/)
  })
})
