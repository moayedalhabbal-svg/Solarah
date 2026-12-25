// Draws every reference case with the real components, in both languages, and reads the text.
import i18next from 'i18next'
import { renderToStaticMarkup } from 'react-dom/server'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { StaticRouter } from 'react-router-dom'
import { beforeAll, describe, expect, it } from 'vitest'
import { computeDesign } from '../../engine/design.js'
import { listStrings, partsList } from '../../engine/plan.js'
import { CASES, dataFor } from '../../engine/__tests__/cases.js'
import ar from '../../locales/ar.json'
import en from '../../locales/en.json'
import Assumptions from '../result/Assumptions.jsx'
import Checks from '../result/Checks.jsx'
import Connections from '../result/Connections.jsx'
import Details from '../result/Details.jsx'
import Energy from '../result/Energy.jsx'
import Money from '../result/Money.jsx'
import NextSteps from '../result/NextSteps.jsx'
import Options from '../result/Options.jsx'
import Summary from '../result/Summary.jsx'
import Landing from '../../pages/Landing.jsx'
import Methodology from '../../pages/Methodology.jsx'
import Products from '../../pages/Products.jsx'

const missing = new Set()
const languages = {}
beforeAll(async () => {
  for (const [lng, translation] of Object.entries({ en, ar })) {
    languages[lng] = i18next.createInstance()
    await languages[lng].use(initReactI18next).init({
      resources: { [lng]: { translation } }, lng, fallbackLng: false, interpolation: { escapeValue: false },
      saveMissing: true, missingKeyHandler: (_l, _n, key) => missing.add(`${lng}: ${key}`),
    })
  }
})

const render = (page, lng) => renderToStaticMarkup(<I18nextProvider i18n={languages[lng]}><StaticRouter location="/">{page}</StaticRouter></I18nextProvider>)
const draw = (design, lng) => render(
  <>
    <Summary design={design} /><Options design={design} /><Energy design={design} print /><Checks design={design} />
    <Money design={design} print /><Details design={design} name="Test" print /><Assumptions design={design} /><NextSteps design={design} />
    <Connections design={design} /><Options design={design} print /><Checks design={design} print /><NextSteps design={design} print /><Details design={design} name="Test" />
  </>, lng)

const extra = {
  backup: { ...CASES.G, inputs: { ...CASES.G.inputs, goal: 'backup', backup: { powerKw: 2, hours: 4 } } },
  maxSolar: { ...CASES.G, inputs: { ...CASES.G.inputs, goal: 'maxSolar', exportPrice: 0.5 } },
}

describe('result screens', () => {
  it.each([...Object.keys(CASES), ...Object.keys(extra)])('case %s has every word and no broken number', name => {
    const design = computeDesign((CASES[name] ?? extra[name]).inputs, dataFor(CASES[name] ? name : 'G'))
    expect(design.ok).toBe(true)
    missing.clear()
    for (const lng of ['en', 'ar']) {
      const html = draw(design, lng)
      expect([...missing]).toEqual([])
      expect(html).not.toMatch(/NaN|undefined|Infinity|\bnull\b|\[object|\{\{/)
      // A dash means "no value". A cable without a breaker is the only place for one.
      expect(html).not.toMatch(/<dd[^>]*>–</)
    }
  })

  it.each(Object.keys(CASES))('case %s: strings and parts add up to the panels', name => {
    const design = computeDesign(CASES[name].inputs, dataFor(name))
    expect(listStrings(design).reduce((sum, s) => sum + s.panels, 0)).toBe(design.panelCount)
    const parts = partsList(design)
    expect(parts.find(p => p.id === 'panel').quantity).toBe(design.panelCount)
    for (const p of parts) expect(p.quantity).toBeGreaterThan(0)
  })
})

it('explains every part that can be in a system, in both languages', () => {
  for (const words of [en, ar]) for (const part of [...Object.keys(en.connect.what)]) {
    expect(words.connect.what[part], part).toBeTruthy()
    expect(words.sld[part], part).toBeTruthy()
  }
})

describe('pages without a design', () => {
  it.each([['landing', <Landing key="l" />], ['methodology', <Methodology key="m" />], ['equipment', <Products key="p" />]])('%s has every word and no broken number', (_, page) => {
    missing.clear()
    for (const lng of ['en', 'ar']) expect(render(page, lng)).not.toMatch(/NaN|undefined|Infinity|\bnull\b|\[object|\{\{/)
    expect([...missing]).toEqual([])
  })
})

describe('translations', () => {
  const flat = (node, path = '') => (typeof node === 'object' ? Object.entries(node).flatMap(([k, v]) => flat(v, `${path}/${k}`)) : [[path, String(node)]])
  // Arabic has six plural forms and English two, so plural keys are compared without their ending.
  const plain = key => key.replace(/_(zero|one|two|few|many|other)$/, '')
  const [english, arabic] = [en, ar].map(d => new Map(flat(d)))
  const keys = map => [...new Set([...map.keys()].map(plain))].sort()
  it('has the same keys in both languages', () => expect(keys(arabic)).toEqual(keys(english)))
  it('uses the same placeholders in both languages', () => {
    const holes = text => [...text.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]).sort().join()
    expect([...english].filter(([k]) => plain(k) === k).filter(([k, v]) => holes(v) !== holes(arabic.get(k) ?? '')).map(([k]) => k)).toEqual([])
  })
})
