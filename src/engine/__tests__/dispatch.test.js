import { describe, expect, it } from 'vitest'
import { BATTERIES, INVERTERS } from '../../data/equipment.js'
import { batteryLifeYears, chooseBattery } from '../battery.js'
import { HOURS } from '../calendar.js'
import { dispatch, totals } from '../dispatch.js'

// Every day: 10 kWh DC at noon, 1 kWh load at noon and 2 kWh at 20:00.
const daily = pairs => Float64Array.from({ length: HOURS }, (_, h) => pairs[h % 24] ?? 0)
const pvDcKwh = daily({ 12: 10 }), loadKwh = daily({ 12: 1, 20: 2 })
const battery = { usableKwh: 5, powerKw: 5, roundTripEfficiency: 0.81 }

describe('hourly energy flow', () => {
  it('works by hand without a battery', () => {
    // Load takes 1 kWh. The other 9 are above the 5 kW limit: 4 exported, 5 lost.
    const t = totals(dispatch({ pvDcKwh, loadKwh, acPowerKw: 5, efficiency: 1 }))
    expect(t.solarToLoad).toBeCloseTo(365)
    expect(t.exported).toBeCloseTo(4 * 365)
    expect(t.curtailedDc).toBeCloseTo(5 * 365)
    expect(t.imported).toBeCloseTo(2 * 365)
  })
  it('works by hand with a battery', () => {
    // Evening: 2 kWh out needs 2 / 0.9 = 2.222 kWh stored, which takes 2.222 / 0.9 = 2.469 kWh to refill.
    const f = dispatch({ pvDcKwh, loadKwh, acPowerKw: 5, efficiency: 1, battery })
    expect(f.batteryToLoad[24 * 100 + 20]).toBeCloseTo(2)
    expect(f.charge[24 * 100 + 12]).toBeCloseTo(2 / 0.81)
    expect(totals(f, battery).imported).toBeCloseTo(0)
  })
  it('keeps the backup reserve', () => {
    const f = dispatch({ pvDcKwh, loadKwh, acPowerKw: 5, efficiency: 1, battery, reserveKwh: 4 })
    expect(Math.min(...f.soc)).toBeGreaterThanOrEqual(4 - 1e-9)
  })
  it.each([[true, null], [true, battery], [false, battery]])('balances every hour (grid %s)', (grid, bank) => {
    const efficiency = 0.96
    const f = dispatch({ pvDcKwh, loadKwh, acPowerKw: 5, efficiency, battery: bank, grid })
    let before = f.startSoc
    for (let h = 0; h < HOURS; h++) {
      expect(f.solarToLoad[h] + f.batteryToLoad[h] + f.imported[h] + f.unserved[h]).toBeCloseTo(loadKwh[h], 9)
      expect((f.solarToLoad[h] + f.exported[h]) / efficiency + f.charge[h] + f.curtailedDc[h]).toBeCloseTo(pvDcKwh[h], 9)
      expect(f.soc[h] - before).toBeCloseTo(f.charge[h] * 0.9 - f.discharge[h] / 0.9, 9)
      before = f.soc[h]
    }
  })
})

describe('battery choice', () => {
  it('matches voltage windows', () => {
    for (const inverter of INVERTERS.filter(i => i.batteryV)) {
      const { battery: b } = chooseBattery({ inverter, units: 1, usableKwh: 6 })
      expect(b.minV).toBeGreaterThanOrEqual(inverter.batteryV[0])
      expect(b.maxV).toBeLessThanOrEqual(inverter.batteryV[1])
    }
  })
  it('gives real quantities: 10 kWh from US5000 is 3 modules of 4.56', () => {
    const bank = chooseBattery({ inverter: INVERTERS.find(i => i.id === 'deye5'), units: 1, usableKwh: 10 })
    expect(bank).toMatchObject({ quantity: 3, meetsRequest: true })
    expect(bank.usableKwh).toBeCloseTo(13.68)
  })
  it('ends life at the cycle limit or the calendar limit', () => {
    const us5000 = BATTERIES[0]
    expect(batteryLifeYears(us5000, 750)).toBe(8) // 6,000 / 750
    expect(batteryLifeYears(us5000, 100)).toBe(12)
  })
})
