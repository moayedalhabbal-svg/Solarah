import { describe, expect, it } from 'vitest'
import { toCsv } from '../csv.js'

describe('toCsv', () => {
  it('quotes commas and quotes', () => {
    expect(toCsv([['a,b', 'say "hi"', 3, null]])).toBe('"a,b","say ""hi""","3",""')
  })
  it('defuses spreadsheet formulas in text but leaves negative numbers alone', () => {
    expect(toCsv([['=1+1', '@x', -5]])).toBe('"\'=1+1","\'@x","-5"')
  })
})
