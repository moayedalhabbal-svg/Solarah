import { describe, expect, it } from 'vitest'
import { INVERTERS, MODULES } from '../../data/equipment.js'
import { chooseInverter } from '../inverter.js'
import { coldVoc, hotVmp, layoutStrings, parallelLimits, seriesLimits } from '../strings.js'

const trina = MODULES.find(m => m.id === 'trina-440')
const inverter = id => INVERTERS.find(i => i.id === id)
const temps = { recordMinC: 0, maxCellC: 75 }

describe('string design', () => {
  it('calculates cold and hot voltage by hand', () => {
    expect(coldVoc(trina, 0)).toBeCloseTo(52.2 * 1.06, 6) // 55.332 V
    expect(hotVmp(trina, 75)).toBeCloseTo(44.0 * 0.855, 6) // 37.62 V
  })
  it('finds the series limits by hand', () => {
    // SG5.0RS: floor(600 / 55.332) = 10. MPPT top: 560 / (44 x 1.06) = 12. Minimum: 40 / 37.62 -> 2.
    expect(seriesLimits(trina, inverter('sg5rs'), temps)).toEqual({ min: 2, max: 10 })
    // SG110CX: floor(1100 / 55.332) = 19. Start 250 V / (52.2 x 0.88) = 5.44 -> 6.
    expect(seriesLimits(trina, inverter('sg110cx'), temps)).toEqual({ min: 6, max: 19 })
  })
  it('counts parallel strings by running and fault current', () => {
    // SG110CX: 26 A / 13.48 A = 1 for the 570 W panel, 26 / 10.01 = 2 for the 440 W panel.
    expect(parallelLimits(MODULES.find(m => m.id === 'jinko-570'), inverter('sg110cx'))[0]).toBe(1)
    expect(parallelLimits(trina, inverter('sg110cx'))[0]).toBe(2)
    // SUN-5K: 13 A is less than 13.48 A, so the large panel cannot be used at all.
    expect(parallelLimits(MODULES.find(m => m.id === 'jinko-570'), inverter('deye5'))).toEqual([0, 0])
  })
  it('splits 13 and 15 panels instead of building an over-voltage string', () => {
    // 13 panels in one string would reach 13 x 55.332 = 719 V on a 600 V inverter.
    expect(layoutStrings(13, trina, inverter('sg5rs'), temps).trackers).toEqual([
      { tracker: 1, strings: 1, modulesPerString: 7 }, { tracker: 2, strings: 1, modulesPerString: 6 },
    ])
    expect(layoutStrings(15, trina, inverter('sg5rs'), temps).coldVocV).toBeCloseTo(8 * 55.332, 3)
  })
  it('never breaks a limit for any panel, inverter, size or climate', () => {
    for (const module of MODULES) for (const inv of INVERTERS) for (const recordMinC of [-25, 0, 10]) {
      const limits = parallelLimits(module, inv)
      for (let n = 1; n <= 60; n++) {
        const layout = layoutStrings(n, module, inv, { recordMinC, maxCellC: 80 })
        if (!layout) continue
        expect(layout.panels).toBeLessThanOrEqual(n)
        expect(layout.panels).toBe(layout.trackers.reduce((s, t) => s + t.strings * t.modulesPerString, 0))
        for (const t of layout.trackers) {
          expect(t.modulesPerString * coldVoc(module, recordMinC)).toBeLessThanOrEqual(Math.min(inv.maxDcV, module.maxSystemV))
          expect(t.modulesPerString * hotVmp(module, 80)).toBeGreaterThanOrEqual(inv.mpptMinV)
          expect(t.strings).toBeLessThanOrEqual(limits[t.tracker - 1])
        }
      }
    }
  })
  it('picks the right phase and adds units for large sites', () => {
    const pick = o => chooseInverter({ module: trina, temps, needs: 'grid', phases: 3, ...o })
    expect(pick({ panelCount: 12, phases: 1 }).inverter.phases).toBe(1)
    const large = pick({ panelCount: 2000 })
    expect(large.units).toBeGreaterThan(5)
    expect(large.dcAcRatio).toBeGreaterThanOrEqual(1)
    expect(large.dcAcRatio).toBeLessThanOrEqual(1.3)
    expect(pick({ panelCount: 12, phases: 1, needs: 'offGrid' }).inverter.backup.offGrid).toBe(true)
  })
})
