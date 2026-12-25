import { renderToStaticMarkup } from 'react-dom/server'
import i18next from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { describe, expect, it } from 'vitest'
import { DemoBookingCard, DemoEngineers, DemoProducts } from '../Demo.jsx'
import { DEMO_ENGINEERS, DEMO_PRODUCTS } from '../../data/demo.js'
import { BATTERIES, INVERTERS, MODULES } from '../../data/equipment.js'
import ar from '../../locales/ar.json'
import en from '../../locales/en.json'

const count = (html, text) => html.split(text).length - 1

describe.each([['en', en], ['ar', ar]])('demo content in %s', (lng, words) => {
  const i18n = i18next.createInstance()
  i18n.use(initReactI18next).init({ lng, resources: { [lng]: { translation: words } }, interpolation: { escapeValue: false }, initAsync: false })
  it('says that nothing is sent before and after a booking', () => {
    const card = renderToStaticMarkup(<I18nextProvider i18n={i18n}><DemoBookingCard booking={{ engineer: DEMO_ENGINEERS[0].id, date: '2027-01-05T10:00:00Z', time: '10:30' }} /></I18nextProvider>)
    expect(card).toContain(words.demo.bookedNote)
    expect(card).toContain(`>${words.demo.badge}<`)
  })
  const html = Page => renderToStaticMarkup(<I18nextProvider i18n={i18n}><Page /></I18nextProvider>)

  it('labels every invented person and product, and leads nowhere outside the page', () => {
    const people = html(DemoEngineers), products = html(DemoProducts)
    expect(count(people, `>${words.demo.badge}<`)).toBe(DEMO_ENGINEERS.length)
    expect(count(products, `>${words.demo.badge}<`)).toBe(DEMO_PRODUCTS.length)
    expect(people).toContain(words.demo.engineersNote)
    expect(products).toContain(words.demo.productsNote)
    expect(/<a |mailto:|tel:|demo\.\w+/.exec(people + products)?.[0]).toBeUndefined()
  })
})

it('keeps demo products out of the equipment that the calculator uses', () => {
  const real = [...MODULES, ...INVERTERS, ...BATTERIES].map(p => p.id)
  expect(DEMO_PRODUCTS.filter(p => real.includes(p.id))).toEqual([])
})
