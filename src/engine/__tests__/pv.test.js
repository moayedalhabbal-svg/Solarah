import { describe, expect, it } from 'vitest'
import { MODULES } from '../../data/equipment.js'
import { computeDesign } from '../design.js'
import { optimalTilt, planeOfArray, pvOutput } from '../pv.js'
import { CASES, dataFor } from './cases.js'
import { HOURS } from '../calendar.js'
import { cityYear } from './cases.js'

const module = MODULES[0]
const flat = value => new Float64Array(HOURS).fill(value)
// Overcast sky all year: 500 W/m2 diffuse, no beam, 25 °C.
const overcast = { lat: 30, lon: 31, ghi: flat(500), dni: flat(0), dhi: flat(500), tempC: flat(25) }
const south = { tiltDeg: 0, azimuthDeg: 180 }
const base = { ...south, mounting: 'open', module }

describe('PV output', () => {
  it('sees the whole sky when level, and half sky plus ground when vertical', () => {
    expect(planeOfArray(overcast, south).global[12]).toBeCloseTo(500, 6)
    // 500 x (1 + cos 90)/2 + 500 x 0.2 x (1 - cos 90)/2 = 250 + 50
    expect(planeOfArray(overcast, { tiltDeg: 90, azimuthDeg: 180 }).global[12]).toBeCloseTo(300, 6)
  })
  it('matches a hand calculation with no other losses', () => {
    // Reflection: 1 - 0.05 x (1/cos 60 - 1) = 0.95, so 475 W/m2.
    // Module efficiency: 0.440 / (1.762 x 1.134) = 0.22021.
    // Cell: 25 + 500 x 0.9 x (1 - 0.22021) / 29 = 37.100 °C.
    // Power: 0.475 x (1 - 0.0029 x 12.100) = 0.458332 kW per kW.
    const out = pvOutput(overcast, { ...base, losses: {} })
    expect(out.maxCellC).toBeCloseTo(37.1, 2)
    expect(out.dcPerKw[12]).toBeCloseTo(0.458332, 5)
  })
  it('accounts for every loss once', () => {
    const out = pvOutput(cityYear('cairo'), { ...base, tiltDeg: 26, shading: 0.1 })
    const lost = out.budget.reduce((sum, x) => sum + x.kwhPerKw, 0)
    expect(out.irradiationKwhPerM2 - lost).toBeCloseTo(out.dcKwhPerKw, 6)
    expect(out.dcPerKw.reduce((a, b) => a + b, 0)).toBeCloseTo(out.dcKwhPerKw, 6)
    expect(new Set(out.budget.map(b => b.name)).size).toBe(out.budget.length)
  })
  it('falls in exact proportion to shading', () => {
    const run = shading => pvOutput(cityYear('cairo'), { ...base, shading }).dcKwhPerKw
    expect(run(0.25) / run(0)).toBeCloseTo(0.75, 10)
  })
  it('loses energy when steep or facing away from the sun', () => {
    const run = p => pvOutput(cityYear('cairo'), { ...base, ...p }).dcKwhPerKw
    const good = run({ tiltDeg: 26, azimuthDeg: 180 })
    expect(run({ tiltDeg: 80, azimuthDeg: 180 })).toBeLessThan(good * 0.8)
    expect(run({ tiltDeg: 26, azimuthDeg: 0 })).toBeLessThan(good * 0.8)
  })
  it('gives a small tilt at the equator and faces the right way in each hemisphere', () => {
    expect(optimalTilt({ ...cityYear('nairobi'), lat: 0 }).tiltDeg).toBeLessThan(8)
    expect(optimalTilt(cityYear('sydney')).azimuthDeg).toBe(0)
    expect(optimalTilt(cityYear('berlin')).tiltDeg).toBeGreaterThan(30)
  })
  it('is the best tilt for the direction the panels really face', () => {
    for (const [city, azimuthDeg] of [['cairo', 270], ['berlin', 225], ['berlin', 0], ['sydney', 90]]) {
      const resource = cityYear(city)
      const yearly = tiltDeg => planeOfArray(resource, { tiltDeg, azimuthDeg }).effective.reduce((a, b) => a + b, 0)
      const all = Array.from({ length: 66 }, (_, t) => yearly(t))
      expect(yearly(optimalTilt(resource, azimuthDeg).tiltDeg)).toBeGreaterThan(Math.max(...all) * 0.999)
    }
  })
})

describe('the tilt chosen for a flat roof', () => {
  const design = (place, change) => computeDesign({ ...CASES[place].inputs, ...change }, dataFor(place))
  it('is never flatter than the 10° at which rain still cleans the glass', () => {
    expect(design('J').array).toMatchObject({ tiltDeg: 10, tiltChosen: true })
    expect(design('G', { azimuthDeg: 270, tiltDeg: null }).array.tiltDeg).toBe(10)
  })
  it('gives way to the tilt that the user typed', () => expect(design('G', { tiltDeg: 3 }).array).toMatchObject({ tiltDeg: 3, tiltChosen: false }))
})
