import { describe, expect, it } from 'vitest'
import { acceptAnswers, decodeAnswers, DEFAULT_ANSWERS, encodeAnswers, readNumber, toEngineInputs } from '../answers.js'
import { parseMeterCsv } from '../meterCsv.js'
import { firstBadStep, stepProblems } from '../validateAnswers.js'

const place = { name: 'Cairo', nameAr: 'القاهرة', lat: 30.04, lon: 31.24, timeZone: 'Africa/Cairo', country: 'EG' }
const complete = { ...DEFAULT_ANSWERS, name: 'Family home', place, country: 'EG', bill: '1500' }

describe('fields hidden by the simple form', () => {
  const inputs = change => toEngineInputs({ ...DEFAULT_ANSWERS, phases: '3', tilt: '80', azimuth: '0', panelCount: '7', ...change })
  it('do not change the result', () => {
    const hidden = inputs({ mode: 'simple' })
    for (const key of ['phases', 'tiltDeg', 'azimuthDeg', 'panelCount']) expect(hidden[key] ?? null).toBe(null)
  })
  it('count when they are shown', () => {
    expect(inputs({ mode: 'expert' })).toMatchObject({ phases: 3, tiltDeg: 80, azimuthDeg: 0, panelCount: 7 })
    expect(inputs({ mode: 'simple', roofType: 'pitched' })).toMatchObject({ tiltDeg: 80, azimuthDeg: 0 })
  })
})

describe('readNumber', () => {
  it.each([['1500', 1500], ['1,500.5', 1500.5], ['١٥٠٠٫٥', 1500.5], ['۱۲', 12], [' 7 ', 7], ['', null], ['abc', null], ['1.2.3', null], [null, null]])('reads %s as %s', (text, value) => {
    expect(readNumber(text)).toBe(value)
  })
})

describe('sharing', () => {
  it('carries every answer except the name', () => {
    const back = decodeAnswers(encodeAnswers({ ...complete, mode: 'expert', shading: 'light', price: '1.9' }))
    expect(back).toEqual({ ...complete, name: '', mode: 'expert', shading: 'light', price: '1.9' })
  })
  it('turns meter data into 12 monthly totals', () => {
    const back = decodeAnswers(encodeAnswers({ ...complete, loadMethod: 'meter', meter: Array(8760).fill(1) }))
    expect(back.loadMethod).toBe('energy')
    expect(back.monthlyKwh).toEqual([744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744])
  })
  it('refuses broken text and other versions', () => {
    for (const text of ['', 'abc', '%%%', btoa('{"v":2}'), btoa('null')]) expect(decodeAnswers(text)).toBe(null)
  })
  it('drops values of the wrong kind instead of crashing', () => {
    const odd = acceptAnswers({
      v: 3, sector: 'castle', loadMethod: 'x', bill: { a: 1 }, monthlyBills: { length: 12 }, meter: 'no', appliances: [null, 5, { id: 'ac' }],
      place: { lat: 'x', lon: 2 }, shading: '__proto__', extra: 1,
    })
    expect(odd).toEqual({ ...DEFAULT_ANSWERS, appliances: [{ id: 'ac' }] })
    expect(firstBadStep(odd)).toBe('place')
  })
})

describe('engine inputs', () => {
  it('uses expert answers only in expert mode', () => {
    const typed = { ...complete, panelCount: '12', discountRate: '5' }
    expect(toEngineInputs(typed).panelCount).toBe(undefined)
    expect(toEngineInputs({ ...typed, mode: 'expert' })).toMatchObject({ panelCount: 12, discountRate: 0.05 })
  })
  it('has no backup or goal off the grid', () => {
    expect(toEngineInputs({ ...complete, connection: 'offGrid', goal: 'backup' })).toMatchObject({ goal: undefined, backup: null, battery: 'auto' })
  })
})

describe('form checks', () => {
  it('accepts a complete form and names the first incomplete step', () => {
    expect(firstBadStep(complete)).toBe(null)
    expect(firstBadStep({ ...complete, place: null })).toBe('place')
    expect(firstBadStep({ ...complete, bill: '' })).toBe('use')
    expect(firstBadStep({ ...complete, roofKnown: true })).toBe('roof')
    expect(firstBadStep({ ...complete, mode: 'expert', panelCount: '1' })).toBe('goal')
  })
  it('asks for a price only where no tariff is known', () => {
    expect(stepProblems('use', { ...complete, country: 'AU' })).toEqual({ price: ['priceNeeded'] })
    expect(stepProblems('use', { ...complete, price: '-1' })).toEqual({ price: ['priceNotPositive'] })
  })
})

describe('meter file', () => {
  const rows = (n, value) => Array.from({ length: n }, (_, i) => `2025-01-01 ${i},${value}`).join('\n')
  it('reads hourly and 15-minute years, with or without a header', () => {
    expect(parseMeterCsv(`time,kWh\n${rows(8760, 0.5)}`).hourly[8759]).toBe(0.5)
    const quarter = parseMeterCsv(rows(35040, 0.25)).hourly
    expect(quarter).toHaveLength(8760)
    expect(quarter[100]).toBe(1)
  })
  it('removes 29 February from a leap year', () => {
    const list = Array.from({ length: 8784 }, (_, i) => (i >= 59 * 24 && i < 60 * 24 ? 99 : 1)).join('\n')
    expect(Math.max(...parseMeterCsv(list).hourly)).toBe(1)
  })
  it('explains what is wrong', () => {
    expect(parseMeterCsv(rows(100, 1))).toEqual({ error: 'meterLength', row: 100 })
    expect(parseMeterCsv('1\n-2')).toEqual({ error: 'meterNegative', row: 2 })
    expect(parseMeterCsv('1\nx')).toEqual({ error: 'meterBadRow', row: 2 })
  })
})
