import { renderToStaticMarkup } from 'react-dom/server'
import i18next from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { describe, expect, it } from 'vitest'
import { DemoEngineers, DemoProducts } from '../Demo.jsx'
import { DEMO_ENGINEERS, DEMO_PRODUCTS } from '../../data/demo.js'
import { BATTERIES, INVERTERS, MODULES } from '../../data/equipment.js'
import ar from '../../locales/ar.json'
import en from '../../locales/en.json'

const count = (html, text) => html.split(text).length - 1

describe.each([['en', en], ['ar', ar]])('demo content in %s', (lng, words) => {
  const i18n = i18next.createInstance()
  i18n.use(initReactI18next).init({ lng, resources: { [lng]: { translation: words } }, interpolation: { escapeValue: false }, initAsync: false })
  const html = Page => renderToStaticMarkup(<I18nextProvider i18n={i18n}><Page /></I18nextProvider>)

  it('labels every invented person and product, and offers no way to contact or buy', () => {
    const people = html(DemoEngineers), products = html(DemoProducts)
    expect(count(people, `>${words.demo.badge}<`)).toBe(DEMO_ENGINEERS.length)
    expect(count(products, `>${words.demo.badge}<`)).toBe(DEMO_PRODUCTS.length)
    expect(people).toContain(words.demo.engineersNote)
    expect(products).toContain(words.demo.productsNote)
    expect(people + products).not.toMatch(/<a |<button|demo\.\w+/)
  })
})

it('keeps demo products out of the equipment that the calculator uses', () => {
  const real = [...MODULES, ...INVERTERS, ...BATTERIES].map(p => p.id)
  expect(DEMO_PRODUCTS.filter(p => real.includes(p.id))).toEqual([])
})
