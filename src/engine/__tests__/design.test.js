import { describe, expect, it } from 'vitest'
import { computeDesign } from '../design.js'
import { CASES, dataFor } from './cases.js'
import { invariants } from './invariants.js'

const run = (name, extra = {}) => computeDesign({ ...CASES[name].inputs, ...extra }, dataFor(name))

describe('reference cases', () => {
  it.each(Object.keys(CASES))('case %s obeys every rule', name => invariants(run(name)))

  it('C: runs well under a second', () => {
    const start = performance.now()
    run('C')
    expect(performance.now() - start).toBeLessThan(1000)
  })
  it('H: an off-grid farm meets its target', () => {
    expect(run('H').offGrid).toMatchObject({ met: true })
  })
  it('I: a 10 m2 roof limits the system', () => {
    const d = run('I')
    expect(d.array.roofLimited).toBe(true)
    expect(d.panelCount).toBeLessThanOrEqual(4)
  })
  it('K: heavy shade cuts yield by a quarter', () => {
    expect(run('K').energy.specificYieldKwhPerKw / run('G').energy.specificYieldKwhPerKw).toBeCloseTo(0.75, 2)
  })
  it('L: says plainly that solar does not pay for a tiny demand', () => {
    const d = run('L')
    expect(d.verdict.pays).toBe(false)
    expect(d.verdict.breakEvenPriceFactor).toBeGreaterThan(1)
  })
})

describe('every answer changes the result', () => {
  const g = run('G')
  it.each([
    ['shading', { shading: 'partial' }], ['tilt', { tiltDeg: 80 }], ['direction', { azimuthDeg: 0 }], ['panel model', { moduleId: 'longi-580' }], ['discount rate', { discountRate: 0.02 }], ['price', { pricePerKwh: 3 }], ['phase', { phases: 3 }],
  ])('%s', (_, change) => {
    const { finance, energy, inverter } = run('G', change)
    expect([finance.npv, energy.specificYieldKwhPerKw, inverter.model.id]).not.toEqual([g.finance.npv, g.energy.specificYieldKwhPerKw, g.inverter.model.id])
  })
  it('location', () => {
    const { lat, lon } = CASES.H.inputs
    const aswan = computeDesign({ ...CASES.G.inputs, lat, lon }, dataFor('H'))
    expect(aswan.energy.specificYieldKwhPerKw).toBeGreaterThan(g.energy.specificYieldKwhPerKw)
  })
  it('cable length', () => {
    expect(run('G', { lengths: { dcM: 80 } }).electrical.string.sizeMm2).toBeGreaterThan(g.electrical.string.sizeMm2)
  })
  it('floor area, for a business without a bill', () => {
    const area = areaM2 => run('B', { load: { method: 'floorArea', areaM2 } }).demand.annualKwh
    expect(area(2000) / area(1000)).toBeCloseTo(2)
  })
})

describe('goals', () => {
  it('backup keeps the chosen loads on for the chosen time', () => {
    const d = run('G', { goal: 'backup', backup: { powerKw: 1, hours: 4 } })
    expect(d.systemType).toBe('hybrid')
    expect(d.backup).toMatchObject({ met: true, hoursWanted: 4 })
    invariants(d)
  })
  it('most solar covers more demand than lowest cost', () => {
    expect(run('G', { goal: 'maxSolar' }).energy.selfSufficiency).toBeGreaterThan(run('G').energy.selfSufficiency)
  })
  it('lowest cost has the best NPV of every option tried', () => {
    const d = run('G')
    expect(d.finance.npv).toBeCloseTo(Math.max(...d.options.map(o => o.npv)), 6)
  })
})

describe('problems are reported, never guessed around', () => {
  it.each([
    ['priceNotPositive', { pricePerKwh: 0 }], ['locationMissing', { lat: null }], ['loadMissing', { load: null }],
    ['billMissing', { load: { method: 'bill', monthlyBill: 0 } }], ['priceNeeded', { country: 'AU' }],
    ['roofTooSmall', { roof: { type: 'flat', widthM: 1.2, depthM: 1.2 } }], ['backupMissing', { goal: 'backup' }],
  ])('%s', (error, change) => {
    const result = run('G', change)
    expect(result.ok).toBe(false)
    expect(result.errors).toContain(error)
  })
  it('accepts latitude 0', () => expect(run('J').site.lat).toBe(0))
})
