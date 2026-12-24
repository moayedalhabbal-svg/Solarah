import { describe, expect, it } from 'vitest'
import { HOURS, isWeekend, localToUtc, MONTH_OF_DAY, standardOffsetHours } from '../calendar.js'
import { applianceProfile, buildLoad } from '../load.js'
import { annualBill } from '../bill.js'
import { TARIFFS, userTariff } from '../../data/tariffs.js'
import { cityYear } from './cases.js'

const cairo = cityYear('cairo')
const context = { site: { sector: 'residential', country: 'EG', lat: 30 }, resource: cairo, tariff: TARIFFS.EG.residential, date: '2026-12-24', offsetHours: 2 }

describe('calendar', () => {
  it('uses standard time, never daylight saving', () => {
    expect(standardOffsetHours('Africa/Cairo', 31)).toBe(2)
    expect(standardOffsetHours('Europe/Berlin', 13)).toBe(1)
    expect(standardOffsetHours('Australia/Sydney', 151)).toBe(10)
    expect(standardOffsetHours('Asia/Kolkata', 73)).toBe(5.5)
    expect(standardOffsetHours(null, -112)).toBe(-7)
  })
  it('moves local hours to UTC', () => {
    const local = new Float64Array(HOURS)
    local[12] = 1 // noon on 1 January
    expect(localToUtc(local, 2)[10]).toBe(1)
    const half = localToUtc(local, 5.5)
    expect([half[6], half[7]]).toEqual([0.5, 0.5])
  })
  it('knows the weekend: 3 January 2025 is a Friday', () => {
    expect([isWeekend(2, 'EG'), isWeekend(2, 'DE'), isWeekend(4, 'EG'), isWeekend(4, 'DE')]).toEqual([true, false, false, true])
    expect([MONTH_OF_DAY[30], MONTH_OF_DAY[31], MONTH_OF_DAY[364]]).toEqual([0, 1, 11])
  })
})

describe('demand', () => {
  it('adds appliances by hand', () => {
    // 100 W x 6 h x 365 + 2 x 500 W x 1.5 h x 365 = 219 + 547.5 kWh
    const items = [{ watts: 100, hoursPerDay: 6, startHour: 20 }, { watts: 500, quantity: 2, hoursPerDay: 1.5, startHour: 9 }]
    const profile = applianceProfile(items, cairo.tempC)
    expect(profile.reduce((a, b) => a + b, 0)).toBeCloseTo(766.5, 6)
    expect([profile[1], profile[2], profile[9], profile[10]]).toEqual([0.1, 0, 1, 0.5])
  })
  it('runs cooling only on hot days', () => {
    const cold = new Float64Array(HOURS).fill(10)
    expect(Math.max(...applianceProfile([{ watts: 1500, hoursPerDay: 8, startHour: 14, season: 'hot' }], cold))).toBe(0)
  })
  it('returns the energy it was given', () => {
    expect(buildLoad({ method: 'energy', monthlyKwh: 500 }, context).annualKwh).toBeCloseTo(6000, 4)
    const twelve = [100, 110, 120, 130, 200, 300, 400, 400, 300, 200, 120, 100]
    // UTC and local months differ by two hours at each boundary.
    buildLoad({ method: 'energy', monthlyKwh: twelve }, context).monthlyKwh.forEach((v, i) => expect(v).toBeCloseTo(twelve[i], 4))
  })
  it('reproduces the bill it was given', () => {
    const { monthlyKwh } = buildLoad({ method: 'bill', monthlyBill: 1500 }, context)
    expect(annualBill(TARIFFS.EG.residential, monthlyKwh, { date: context.date }) / 12).toBeCloseTo(1500, 0)
    // 220 at 0.30 per kWh is 733.3 kWh a month.
    expect(buildLoad({ method: 'bill', monthlyBill: 220 }, { ...context, tariff: userTariff(0.3) }).annualKwh / 12).toBeCloseTo(733.33, 1)
  })
  it('uses the most energy in the local summer', () => {
    const top = (lat, city) => {
      const { monthlyKwh } = buildLoad({ method: 'energy', monthlyKwh: 500 }, { ...context, resource: cityYear(city), site: { ...context.site, lat } })
      return monthlyKwh.indexOf(Math.max(...monthlyKwh))
    }
    expect([5, 6, 7]).toContain(top(30, 'cairo'))
    expect([11, 0, 1]).toContain(top(-33.9, 'sydney'))
  })
})
