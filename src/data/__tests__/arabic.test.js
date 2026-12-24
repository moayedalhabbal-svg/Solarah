import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import ar from '../../locales/ar.json'
import arabicNotes from '../../locales/notes.ar.json'
import { batteryCostPerKwh, connectionFee, pvCostPerKw } from '../costs.js'
import { COUNTRIES } from '../countries.js'
import { exportRuleFor } from '../exportRules.js'
import { userTariff } from '../tariffs.js'

/** Every note inside the data records, wherever it is nested. */
function collect(node, seen = new Set(), notes = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node) || ArrayBuffer.isView(node)) return notes
  seen.add(node)
  for (const [key, value] of Object.entries(node)) {
    if (key === 'note' && typeof value === 'string') { if (value) notes.add(value) } else collect(value, seen, notes)
  }
  return notes
}
const numbers = text => (text.match(/\d[\d,.]*\d|\d/g) ?? []).sort()

/** Notes in exported records, and in those that only come out of a function. */
async function allNotes() {
  const modules = await Promise.all(Object.values(import.meta.glob('../*.js')).map(load => load()))
  const quotes = [1, 2, 3].map(() => ({ country: 'EG', sector: 'residential', currency: 'EGP', pvPowerKw: 5, totalPrice: 200000 }))
  const made = COUNTRIES.flatMap(c => ['residential', 'commercial', 'industrial'].flatMap(sector => [1, 15, 40, 90, 200, 2000].map(kw => [pvCostPerKw(c, sector, kw), batteryCostPerKwh(c), connectionFee(c, kw)])))
  return collect([modules, made, pvCostPerKw(COUNTRIES.find(c => c.code === 'EG'), 'residential', 5, quotes), exportRuleFor('EG', { userPrice: 1 }), COUNTRIES.map(c => exportRuleFor(c.code)), userTariff(1)])
}

describe('Arabic', () => {
  it('has every data note, with the same numbers in it, and no old ones', async () => {
    const notes = [...await allNotes()]
    expect(notes.filter(n => !arabicNotes[n])).toEqual([])
    const inScreens = readFileSync(new URL('../../lib/assumptionRows.js', import.meta.url), 'utf8')
    expect(Object.keys(arabicNotes).filter(n => !notes.includes(n) && !inScreens.includes(n))).toEqual([])
    // These say a number in words in one language, or write a year range in full.
    const worded = /12 bills|Q3 2026|2025-26/
    expect(notes.filter(n => !worded.test(n) && String(numbers(n)) !== String(numbers(arabicNotes[n])))).toEqual([])
  })
  it('spells the brand one way', () => {
    const text = JSON.stringify([ar, arabicNotes])
    expect(text.match(/سولار(?!ا(?![\u0621-\u064a]))/g) ?? []).toEqual([])
    expect(text).not.toMatch(/Solarah/)
  })
})
