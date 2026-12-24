import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import ar from '../../locales/ar.json'
import arabicNotes from '../../locales/notes.ar.json'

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

describe('Arabic', () => {
  it('has every data note, and the same numbers in it', async () => {
    const modules = await Promise.all(Object.values(import.meta.glob('../*.js')).map(load => load()))
    const notes = [...collect(modules)]
    expect(notes.length).toBeGreaterThan(60)
    expect(notes.filter(n => !arabicNotes[n])).toEqual([])
    // These say a number in words in one language, or write a year range in full.
    const worded = /12 bills|Q3 2026|2025-26/
    expect(notes.filter(n => !worded.test(n) && String(numbers(n)) !== String(numbers(arabicNotes[n])))).toEqual([])
  })
  it('has no note that the data no longer uses', () => {
    // Two notes are made inside functions, so they are looked up in the source text.
    const source = ['costs', 'tariffs', 'exportRules'].map(f => readFileSync(new URL(`../${f}.js`, import.meta.url), 'utf8')).join()
    return Promise.all(Object.values(import.meta.glob('../*.js')).map(load => load())).then(modules => {
      const used = collect(modules)
      expect(Object.keys(arabicNotes).filter(n => !used.has(n) && !source.includes(n))).toEqual([])
    })
  })
  it('spells the brand one way', () => {
    const text = JSON.stringify([ar, arabicNotes])
    expect(text.match(/سولار(?!ا(?![\u0621-\u064a]))/g) ?? []).toEqual([])
    expect(text).not.toMatch(/Solarah/)
  })
})
