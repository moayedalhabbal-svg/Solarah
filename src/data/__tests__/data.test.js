import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CONFIDENCE, SOURCES, record } from '../sources.js'
import { COUNTRIES, countryByCode } from '../countries.js'
import { TARIFFS } from '../tariffs.js'
import { RATES, convert } from '../currency.js'
import { GRID_EMISSIONS } from '../emissions.js'
import { EXPORT_RULES, exportRuleFor } from '../exportRules.js'
import { batteryCostPerKwh, connectionFee, pvCostPerKw } from '../costs.js'
import { BATTERIES, INVERTERS, MODULES } from '../equipment.js'
import { CITIES, nearestCity, searchCities } from '../cities.js'
import { BUSINESS_TYPES, SHIFT_PATTERNS, businessShape, homeShape, shiftShape } from '../loadProfiles.js'
import { pickTypicalYears } from '../nasaPower.js'

const codes = COUNTRIES.map(c => c.code)

describe('sources', () => {
  it('every source has a name, https link, year and access date', () => {
    for (const s of Object.values(SOURCES)) {
      expect(s.name).toBeTruthy()
      expect(s.url).toMatch(/^https:\/\//)
      expect(s.year).toBeGreaterThan(2000)
      expect(s.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
  it('refuses a number that has no source and is not marked unverified', () => {
    expect(() => record(1, 'x', null, 'high')).toThrow()
    expect(() => record(1, 'x', 'nowhere', 'high')).toThrow()
  })
})

describe('countries', () => {
  it('each has a tariff entry and an exchange rate', () => {
    for (const { code, currency } of COUNTRIES) {
      expect(Object.keys(TARIFFS[code])).toEqual(['residential', 'commercial', 'industrial'])
      expect(RATES[currency].value).toBeGreaterThan(0)
    }
  })
  it('every tariff ends with an open bracket and names its source', () => {
    for (const code of codes) {
      for (const t of Object.values(TARIFFS[code]).filter(Boolean)) {
        expect(SOURCES[t.source]).toBeTruthy()
        expect(CONFIDENCE).toContain(t.confidence)
        for (const v of t.versions) {
          expect(v.schedules.at(-1).upTo).toBe(Infinity)
          for (const s of v.schedules) expect(s.blocks.at(-1)[0]).toBeGreaterThanOrEqual(s.upTo)
        }
      }
    }
  })
  it('each except OTHER has grid emissions', () => {
    for (const code of codes.filter(c => c !== 'OTHER')) expect(GRID_EMISSIONS[code].value).toBeGreaterThan(0)
  })
})

describe('connection fee', () => {
  it('follows EgyptERA circular 4 of 2026, article 4', () => {
    expect(connectionFee({ code: 'EG' }, 500).value).toBe(4000)
    expect(connectionFee({ code: 'EG' }, 501).value).toBe(30000)
    expect(connectionFee({ code: 'DE' }, 5)).toBeNull()
  })
})

describe('currency', () => {
  it('converts once through the dollar', () => {
    expect(convert(100, 'USD', 'EGP')).toBeCloseTo(5389.7, 6)
    expect(convert(5389.7, 'EGP', 'USD')).toBeCloseTo(100, 6)
    expect(convert(7, 'EGP', 'EGP')).toBe(7)
  })
  it('refuses an unknown currency', () => {
    expect(() => convert(1, 'USD', 'XXX')).toThrow()
  })
})

describe('export rules', () => {
  it('gives zero where nothing is verified', () => {
    expect(exportRuleFor('KE')).toMatchObject({ type: 'none', price: 0 })
    for (const r of Object.values(EXPORT_RULES)) if (r.confidence === 'unverified') expect(r.price).toBe(0)
  })
  it('drops the German rate after 2026 and above 10 kW', () => {
    expect(exportRuleFor('DE', { pvPowerKw: 8, date: '2026-12-31' }).price).toBe(0.077)
    expect(exportRuleFor('DE', { pvPowerKw: 8, date: '2027-01-01' }).price).toBe(0)
    expect(exportRuleFor('DE', { pvPowerKw: 12, date: '2026-12-31' }).price).toBe(0)
  })
  it('prefers a price the user typed, including zero', () => {
    expect(exportRuleFor('EG', { userPrice: 0 })).toMatchObject({ type: 'payment', price: 0 })
  })
})

describe('costs', () => {
  it('low, mid and high are in order for every country and size', () => {
    for (const country of COUNTRIES) {
      for (const kw of [3, 15, 40, 80, 200, 1000]) {
        const c = pvCostPerKw(country, 'commercial', kw)
        expect(c.low.value).toBeLessThan(c.mid.value)
        expect(c.mid.value).toBeLessThan(c.high.value)
      }
      expect(batteryCostPerKwh(country).mid.value).toBeGreaterThan(0)
    }
  })
  it('uses real quotes only once there are three', () => {
    const quote = perKw => ({ country: 'EG', sector: 'residential', pvPowerKw: 10, batteryKwh: 0, totalPrice: perKw * 10, currency: 'EGP' })
    const egypt = countryByCode('EG')
    expect(pvCostPerKw(egypt, 'residential', 10, [quote(20000), quote(30000)]).mid.value).toBe(42000)
    const real = pvCostPerKw(egypt, 'residential', 10, [quote(33000), quote(20000), quote(30000)])
    expect([real.low.value, real.mid.value, real.high.value]).toEqual([20000, 30000, 33000])
  })
})

describe('equipment', () => {
  it('module power equals Vmp x Imp within 0.5%', () => {
    for (const m of MODULES) {
      expect(Math.abs(m.vmp * m.imp / m.powerW - 1)).toBeLessThan(0.005)
      expect(m.voc).toBeGreaterThan(m.vmp)
      expect(m.isc).toBeGreaterThan(m.imp)
      expect(m.tempCoeffVoc).toBeLessThan(0)
      expect(m.datasheet).toMatch(/^https:/)
    }
  })
  it('inverter tracker lists have matching lengths', () => {
    for (const i of INVERTERS) {
      expect(i.maxInputA).toHaveLength(i.stringsPerMppt.length)
      expect(i.maxShortCircuitA).toHaveLength(i.stringsPerMppt.length)
      expect(i.mpptMaxV).toBeLessThanOrEqual(i.maxDcV)
      expect(i.datasheet).toMatch(/^https:/)
    }
  })
  it('each battery fits at least one hybrid inverter', () => {
    for (const b of BATTERIES) {
      expect(b.usableKwh).toBeLessThanOrEqual(b.nominalKwh)
      expect(INVERTERS.some(i => i.batteryV && i.batteryV[0] <= b.minV && i.batteryV[1] >= b.maxV)).toBe(true)
    }
  })
})

describe('cities', () => {
  const files = readdirSync('public/data/cities')
  it('has at least 40 with unique ids', () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(40)
    expect(new Set(CITIES.map(c => c.id)).size).toBe(CITIES.length)
  })
  it.each(CITIES.map(c => [c.id, c]))('%s has a complete, plausible solar year', (id, city) => {
    expect(files).toContain(`${id}.json`)
    const d = JSON.parse(readFileSync(`public/data/cities/${id}.json`, 'utf8'))
    for (const k of ['ghi', 'dni', 'dhi', 'tempC', 'windMs']) expect(d[k]).toHaveLength(8760)
    expect([d.lat, d.lon]).toEqual([city.lat, city.lon])
    const annual = d.ghi.reduce((a, b) => a + b, 0) / 1000
    const longTerm = d.monthlyGhiPerDay.reduce((s, v, i) => s + v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i], 0)
    expect(annual).toBeGreaterThan(900)
    expect(annual).toBeLessThan(2600)
    expect(Math.abs(annual / longTerm - 1)).toBeLessThan(0.02)
    expect(Math.min(...d.ghi, ...d.dni, ...d.dhi)).toBeGreaterThanOrEqual(0)
    expect(d.recordMinC).toBeLessThanOrEqual(Math.min(...d.tempC) / 10 + 0.05)
  })
  it('finds places by name, Arabic name and distance', () => {
    expect(searchCities('cai')[0].id).toBe('cairo')
    expect(searchCities('الرياض')[0].id).toBe('riyadh')
    expect(nearestCity({ lat: 30.0, lon: 31.2 }).city.id).toBe('cairo')
    // Cairo to Alexandria is about 180 km in a straight line.
    const { km } = nearestCity({ lat: 31.2, lon: 29.92 })
    expect(km).toBeCloseTo(0, 6)
  })
})

describe('typical year', () => {
  it('picks the year closest to the mean and skips missing months', () => {
    const monthly = {}
    for (let y = 2005; y <= 2024; y++) for (let m = 1; m <= 12; m++) monthly[`${y}${String(m).padStart(2, '0')}`] = y === 2010 ? 5 : y % 2 ? 4 : 6
    monthly['200701'] = -999
    // January: nine 6s, nine 4s and one 5, so the mean is 5 and 2010 matches it.
    expect(pickTypicalYears(monthly)[0]).toEqual({ mean: 5, year: 2010 })
  })
})

describe('load shapes', () => {
  const HOURS = 24 * 12
  it.each(['az', 'ny'])('%s shapes average about 1', climate => {
    for (const shape of [homeShape(climate), ...BUSINESS_TYPES.map(t => businessShape(climate, t.id))]) {
      const mean = days => days.flat().reduce((a, b) => a + b, 0) / HOURS
      expect(Math.abs((mean(shape[0]) * 5 + mean(shape[1]) * 2) / 7 - 1)).toBeLessThan(0.02)
    }
  })
  it('shift patterns run only during their hours', () => {
    const [week, weekend] = shiftShape(SHIFT_PATTERNS[0])
    expect(week[0].filter(v => v === 1)).toHaveLength(8)
    expect(weekend[0].filter(v => v === 1)).toHaveLength(0)
  })
})
