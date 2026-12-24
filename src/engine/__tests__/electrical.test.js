import { describe, expect, it } from 'vitest'
import { MODULES } from '../../data/equipment.js'
import { acCable, airTemperatureFactor, nextBreaker, stringCable, stringFuse } from '../cables.js'
import { fitRoof, placePanels, shadowProfileDeg } from '../roof.js'

const trina = MODULES[0]

describe('cables and protection', () => {
  it('sizes a string cable by hand', () => {
    // 8 panels: 352 V. 4 mm2, 20 m: 2 x 20 x 10.01 x 0.00649 / 352 = 0.738%.
    const cable = stringCable({ module: trina, lengthM: 20, modulesPerString: 8 })
    expect(cable.sizeMm2).toBe(4)
    expect(cable.dropFraction).toBeCloseTo(0.00738, 4)
    // 60 m gives 2.2% on 4 mm2 and 1.47% on 6 mm2, and the target is 1.5%.
    expect(stringCable({ module: trina, lengthM: 60, modulesPerString: 8 }).sizeMm2).toBe(6)
  })
  it('sizes single-phase and three-phase output by hand', () => {
    // 21.7 A x 1.25 = 27.1 -> 32 A breaker. 4 mm2: 48 A. Drop 2 x 15 x 21.7 x 0.0058783 / 230 = 1.66%.
    expect(acCable({ currentA: 21.7, phases: 1, lengthM: 15, airC: 40 })).toMatchObject({ breakerA: 32, sizeMm2: 4 })
    expect(acCable({ currentA: 21.7, phases: 1, lengthM: 15, airC: 40 }).dropFraction).toBeCloseTo(0.01664, 4)
    // 158.8 A x 1.25 = 198.5 -> 200 A. 70 mm2 carries 220 A. Drop 1.732 x 15 x 158.8 x 0.0003431 / 400.
    const large = acCable({ currentA: 158.8, phases: 3, lengthM: 15, airC: 40 })
    expect(large).toMatchObject({ breakerA: 200, sizeMm2: 70, runs: 1 })
    expect(large.dropFraction).toBeCloseTo(0.00354, 4)
  })
  it('uses three-phase current, not single-phase', () => {
    // 137 kW at 400 V three-phase is 137000 / (1.732 x 400) = 197.7 A, not 595 A.
    expect(137000 / (Math.sqrt(3) * 400)).toBeCloseTo(197.7, 1)
    expect(nextBreaker(197.7 * 1.25)).toBe(250)
  })
  it('derates for hot air between table values', () => {
    expect(airTemperatureFactor(40)).toBe(1)
    expect(airTemperatureFactor(47.5)).toBeCloseTo(0.93)
    expect(airTemperatureFactor(5)).toBe(1.26)
  })
  it('asks for string fuses only when parallel strings need them', () => {
    // (n - 1) x 1.25 x 10.67 A against a 25 A module limit: 13.3 A for two strings, 26.7 A for three.
    expect(stringFuse(trina, 1).required).toBe(false)
    expect(stringFuse(trina, 2).required).toBe(false)
    expect(stringFuse(trina, 3)).toMatchObject({ required: true, sizeA: 20 }) // 1.5 x 10.67 = 16.0
  })
})

describe('roof fit', () => {
  it('counts panels on a pitched roof by hand', () => {
    // 9 x 4.6 m, 0.5 m setback: 8 x 3.6 usable. Portrait: 6 across (6.904 m of 8), 2 rows (3.544 m of 3.6).
    const roof = { type: 'pitched', widthM: 9, depthM: 4.6, setbackM: 0.5 }
    const fit = fitRoof(roof, trina, { tiltDeg: 20, azimuthDeg: 180, lat: 30 })
    expect(fit).toMatchObject({ columns: 6, rows: 2, capacity: 12, portrait: true })
  })
  it('finds the solstice shadow angle by hand', () => {
    // Cairo, 10:00 solar: sin h = sin30.05 sin(-23.44) + cos30.05 cos23.44 cos30 = 0.4884, so 29.2 degrees.
    // Azimuth 31.7 degrees off south: atan(tan 29.2 / cos 31.7) = 33.3 degrees.
    expect(shadowProfileDeg(30.05, 180)).toBeCloseTo(33.3, 0)
    expect(shadowProfileDeg(-30.05, 0)).toBeCloseTo(33.3, 0)
  })
  it('spaces flat-roof rows and keeps every panel on the roof', () => {
    const roof = { type: 'flat', widthM: 12, depthM: 10, setbackM: 0.5 }
    const fit = fitRoof(roof, trina, { tiltDeg: 25, azimuthDeg: 180, lat: 30 })
    expect(fit.rowPitchM).toBeGreaterThan(fit.panelDepthM + 0.5)
    const panels = placePanels(fit, roof, 999)
    expect(panels).toHaveLength(fit.capacity)
    for (const p of panels) {
      expect(p.xM + fit.panelWidthM).toBeLessThanOrEqual(11.5 + 1e-9)
      expect(p.yM + fit.panelDepthM).toBeLessThanOrEqual(9.5 + 1e-9)
    }
    expect(new Set(panels.map(p => `${p.xM},${p.yM}`)).size).toBe(fit.capacity)
  })
  it('returns nothing for a roof that is too small', () => {
    expect(fitRoof({ type: 'flat', widthM: 1.5, depthM: 1.5, setbackM: 0.5 }, trina, { tiltDeg: 10, azimuthDeg: 180, lat: 30 }).capacity).toBe(0)
  })
})
