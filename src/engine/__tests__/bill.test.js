import { describe, expect, it } from 'vitest'
import { annualBill, kwhFromBill, monthlyBill } from '../bill.js'
import { TARIFFS, userTariff } from '../../data/tariffs.js'

const DATE = '2026-12-24'
const egypt = TARIFFS.EG.residential
const FEES = { 50: 1, 100: 2, 200: 6, 300: 11, 400: 15, 500: 15, 600: 15, 700: 25, 800: 25, 900: 25, 1000: 25, 2000: 40 }

describe('Egyptian household bill', () => {
  // The bills printed in the regulator's August 2026 statement, in EGP, without the monthly fee.
  it.each([
    [50, 34], [100, 83], [200, 230], [300, 403], [400, 597], [500, 811],
    [600, 1025], [700, 1687], [800, 1928], [900, 2169], [1000, 2410], [2000, 5480],
  ])('%i kWh costs %i EGP', (kwh, expected) => {
    expect(Math.abs(monthlyBill(egypt, kwh, { date: DATE }) - FEES[kwh] - expected)).toBeLessThanOrEqual(0.5)
  })

  it('reprices every unit when a threshold is crossed', () => {
    // 650 kWh: 200 x 1.15 + 150 x 1.73 + 300 x 2.14 = 1131.5, plus 15. 651 kWh: 651 x 2.41 = 1568.91, plus 25.
    expect(monthlyBill(egypt, 650, { date: DATE })).toBeCloseTo(1146.5, 6)
    expect(monthlyBill(egypt, 651, { date: DATE })).toBeCloseTo(1593.91, 6)
  })
})

describe('other tariffs', () => {
  it('Dubai: 3,000 kWh is (2000 x 0.29 + 1000 x 0.34) x 1.05 = 966 AED', () => {
    expect(monthlyBill(TARIFFS.AE.residential, 3000, { date: DATE })).toBeCloseTo(966, 6)
  })
  it('Saudi rates change on 1 January 2027', () => {
    expect(monthlyBill(TARIFFS.SA.residential, 1000, { date: '2026-12-31' })).toBeCloseTo(207, 6)
    expect(monthlyBill(TARIFFS.SA.residential, 1000, { date: '2027-01-01' })).toBeCloseTo(241.5, 6)
  })
  it('Morocco: 160 kWh is charged entirely at the second band', () => {
    expect(monthlyBill(TARIFFS.MA.residential, 160, { date: DATE })).toBeCloseTo(171.712, 6)
  })
  it('Ontario uses a 600 kWh first tier in summer and 1,000 kWh in winter', () => {
    expect(monthlyBill(TARIFFS.CA.residential, 1000, { date: DATE, month: 1 })).toBeCloseTo(112, 6)
    expect(monthlyBill(TARIFFS.CA.residential, 1000, { date: DATE, month: 7 })).toBeCloseTo(120, 6)
  })
})

describe('bill helpers', () => {
  it('adds twelve months', () => {
    expect(annualBill(userTariff(0.5), Array(12).fill(100))).toBeCloseTo(600, 9)
  })
  it.each([[80], [340], [640], [900], [1500]])('recovers %i kWh from its own bill', kwh => {
    expect(kwhFromBill(egypt, monthlyBill(egypt, kwh, { date: DATE }), { date: DATE })).toBeCloseTo(kwh, 3)
  })
  it('returns zero for an empty bill', () => {
    expect(kwhFromBill(egypt, 0)).toBe(0)
  })
})
