import { describe, expect, it } from 'vitest'
import { userTariff } from '../../data/tariffs.js'
import { yearlyBill } from '../billing.js'
import { cashFlow, irr, npv, payback } from '../finance.js'

describe('finance', () => {
  const flows = [-100, 60, 60]
  it('matches textbook values', () => {
    expect(npv(0.1, flows)).toBeCloseTo(-100 + 60 / 1.1 + 60 / 1.21, 10)
    // 60x + 60x^2 = 100 gives x = 0.884437, so the rate is 13.066%.
    expect(irr(flows)).toBeCloseTo(0.13066, 5)
    expect(payback(flows)).toBeCloseTo(1 + 40 / 60, 10)
    // Discounted at 10%: 54.545 then 49.587, so 1 + 45.455 / 49.587.
    expect(payback(flows, 0.1)).toBeCloseTo(1.91667, 4)
  })
  it('says so when money is never recovered', () => {
    expect(irr([-100, 0, 0])).toBeNull()
    expect(payback([-100, 10, 10])).toBeNull()
    // Recovered in year 2, lost again to a replacement, recovered for good in year 4.
    expect(payback([-100, 60, 60, -50, 60])).toBeCloseTo(3.5, 10)
  })
  const base = {
    capex: 1000, savingFirst: 200, savingLast: 200, energyFirstKwh: 1000, omPerYear: 20, replacements: [], years: 10,
    discountRate: 0, degradation: 0, escalation: 0, minYearsToReplace: 3, residualShare: 0,
  }
  it('builds the cash flow by hand', () => {
    const f = cashFlow(base)
    expect(f.npv).toBeCloseTo(-1000 + 10 * 180)
    expect(f.simplePaybackYears).toBeCloseTo(1000 / 180)
    expect(f.lcoePerKwh).toBeCloseTo((1000 + 200) / 10000)
  })
  it('replaces equipment on time, but not near the end', () => {
    const paid = (everyYears, years) => cashFlow({ ...base, years, replacements: [{ cost: 100, everyYears }] }).rows.filter(r => r.replacement).map(r => r.year)
    expect(paid(4, 10)).toEqual([4]) // year 8 is skipped, 2 years are left
    expect(paid(12, 25)).toEqual([12])
    expect(paid(7.5, 25)).toEqual([8, 15])
  })
  it('discounts real LCOE', () => {
    const f = cashFlow({ ...base, omPerYear: 0, years: 1, discountRate: 0.1 })
    expect(f.lcoePerKwh).toBeCloseTo(1000 / (1000 / 1.1))
  })
})

describe('yearly bill with exports', () => {
  const tariff = userTariff(2)
  const months = (...values) => values.concat(Array(12 - values.length).fill(0))
  it('carries net metering credit forward', () => {
    // January exports 100 spare. February needs 60, March needs 60: only 20 is paid for.
    const bill = yearlyBill({ tariff, exportRule: { type: 'netMetering', carry: 'year' }, importKwh: months(0, 60, 60), exportKwh: months(100) })
    expect(bill.paid).toBeCloseTo(40)
  })
  it('keeps credit across years only when the rule says so', () => {
    const importKwh = months(50), exportKwh = Array(11).fill(0).concat(80)
    expect(yearlyBill({ tariff, exportRule: { type: 'netMetering', carry: 'year' }, importKwh, exportKwh }).paid).toBeCloseTo(100)
    expect(yearlyBill({ tariff, exportRule: { type: 'netMetering', carry: 'forever' }, importKwh, exportKwh }).paid).toBeCloseTo(0)
  })
  it('pays a price per exported kWh, or nothing', () => {
    const o = { tariff, importKwh: months(100), exportKwh: months(50) }
    expect(yearlyBill({ ...o, exportRule: { type: 'payment', price: 0.5 } })).toMatchObject({ paid: 200, exportIncome: 25, net: 175 })
    expect(yearlyBill({ ...o, exportRule: { type: 'none', price: 0 } }).net).toBe(200)
  })
})
