// Battery choice by voltage, power and purpose, and its expected life.
import { BATTERY } from '../data/assumptions.js'
import { BATTERIES } from '../data/equipment.js'

const fits = (battery, inverter) => battery.minV >= inverter.batteryV[0] && battery.maxV <= inverter.batteryV[1]
// 48 V modules connect in parallel. High-voltage towers are used one per inverter.
const MAX_LOW_VOLTAGE_MODULES = 16

/**
 * Smallest compatible bank per inverter giving at least the energy and power asked for,
 * shared equally between `units` inverters. Falls back to the largest bank.
 */
export function chooseBattery({ inverter, units, usableKwh, powerKw = 0 }) {
  const banks = BATTERIES.filter(b => fits(b, inverter)).flatMap(battery => {
    const most = battery.nominalV < 60 ? MAX_LOW_VOLTAGE_MODULES : 1
    return Array.from({ length: most }, (_, i) => {
      const perInverter = i + 1
      const limitKw = inverter.batteryMaxA * battery.nominalV / 1000
      return {
        battery, perInverter, quantity: perInverter * units,
        usableKwh: battery.usableKwh * perInverter * units,
        nominalKwh: battery.nominalKwh * perInverter * units,
        powerKw: Math.min(battery.powerKw * perInverter, limitKw) * units,
      }
    })
  }).sort((a, b) => a.usableKwh - b.usableKwh)
  if (!banks.length) return null
  const bank = banks.find(b => b.usableKwh >= usableKwh - 1e-9 && b.powerKw >= powerKw - 1e-9) ?? banks.at(-1)
  return {
    ...bank, meetsRequest: bank.usableKwh >= usableKwh - 1e-9 && bank.powerKw >= powerKw - 1e-9,
    roundTripEfficiency: bank.battery.roundTripEfficiency ?? BATTERY.roundTripFallback.value,
  }
}

/** Years until the rated cycles are used, never more than the calendar life. */
export function batteryLifeYears(battery, fullCyclesPerYear) {
  const cycles = battery.cycleLife ?? BATTERY.cycleLifeFallback.value
  const calendar = BATTERY.calendarLifeYears.value
  return fullCyclesPerYear > 0 ? Math.min(calendar, cycles / fullCyclesPerYear) : calendar
}
