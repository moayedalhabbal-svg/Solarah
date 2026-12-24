// Rules every design must obey, whatever the inputs.
import { expect } from 'vitest'
import { CITIES } from '../../data/cities.js'
import { computeDesign } from '../design.js'
import { cityYear, DATE } from './cases.js'

function numbersAreSafe(value, path = '') {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) && !/upTo|blocks/.test(path)) throw new Error(`${path} is ${value}`)
  } else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => numbersAreSafe(v, `${path}.${k}`))
}

export function invariants(d) {
  expect(d.ok, JSON.stringify(d.errors)).toBe(true)
  numbersAreSafe(d)
  const { energy, inverter, finance, battery } = d
  expect(inverter.coldVocV).toBeLessThanOrEqual(Math.min(inverter.model.maxDcV, d.module.maxSystemV))
  expect(inverter.hotVmpV).toBeGreaterThanOrEqual(inverter.model.mpptMinV)
  expect(inverter.layouts.reduce((s, l) => s + l.panels, 0)).toBe(d.panelCount)
  expect(energy.solarToLoadKwh + energy.batteryToLoadKwh + energy.importedKwh + energy.unservedKwh).toBeCloseTo(energy.annualLoadKwh, 3)
  if (d.systemType === 'gridTied') expect(battery).toBeNull()
  else expect(battery.quantity).toBeGreaterThan(0)
  if (d.systemType === 'offGrid') expect(energy.importedKwh + energy.exportedKwh).toBe(0)
  if (finance.billBefore !== null) expect(finance.annualSaving).toBeLessThanOrEqual(finance.billBefore + finance.exportIncome + 1e-6)
  for (const key of ['capex', 'omPerYear']) expect(finance[key]).toBeGreaterThan(0)
  if (d.array.fit) expect(d.panelCount).toBeLessThanOrEqual(d.array.fit.capacity)
  expect(Object.isFrozen(d) && Object.isFrozen(d.finance.rows[0])).toBe(true)
}

/** Checks one site at several sizes: clear sky and shaded, with a battery, and off grid. */
export function sweep(id, sector, monthlyKwh) {
  const { lat, lon, tz, country } = CITIES.find(c => c.id === id)
  const base = { lat, lon, timeZone: tz, country, sector, businessType: 'office_lg', load: { method: 'energy', monthlyKwh }, pricePerKwh: 0.2 }
  const data = { resource: cityYear(id), date: DATE }
  const clear = computeDesign(base, data)
  invariants(clear)
  expect(computeDesign({ ...base, shading: 'heavy' }, data).energy.specificYieldKwhPerKw).toBeLessThan(clear.energy.specificYieldKwhPerKw)
  if (sector !== 'residential') return
  invariants(computeDesign({ ...base, battery: 'yes' }, data))
  const offGrid = computeDesign({ ...base, connection: 'offGrid' }, data)
  // A large single-phase home can need more than the library's off-grid inverters give.
  if (monthlyKwh > 1000 && !offGrid.ok) expect(offGrid.errors).toEqual(['offGridTooLarge'])
  else invariants(offGrid)
}
export const PLACES = ['cairo', 'riyadh', 'berlin', 'sydney', 'nairobi', 'mumbai', 'phoenix']
