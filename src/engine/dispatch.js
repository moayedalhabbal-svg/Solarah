// Where every kWh goes, hour by hour, for one year.
//
// Panels and battery share the DC side of the inverter. Sunlight serves the loads first,
// then fills the battery, then goes to the grid. The battery serves the loads after dark.
// Hourly steps hide short peaks, so self-use is slightly overstated.
import { HOURS } from './calendar.js'

/**
 * pvDcKwh and loadKwh are hourly. `battery` is null or { usableKwh, powerKw, roundTripEfficiency }.
 * `reserveKwh` is kept for power cuts. Without a grid, shortfall is `unserved`, not `imported`.
 * Returns hourly arrays in kWh. Everything is AC except pvDc, charge, discharge, soc and curtailedDc.
 */
export function dispatch({ pvDcKwh, loadKwh, acPowerKw, efficiency, battery = null, reserveKwh = 0, grid = true }) {
  const series = () => new Float64Array(HOURS)
  const out = { solarToLoad: series(), batteryToLoad: series(), exported: series(), imported: series(), unserved: series(), charge: series(), discharge: series(), curtailedDc: series(), soc: series() }
  const capacity = battery?.usableKwh ?? 0, power = battery?.powerKw ?? 0
  const oneWay = Math.sqrt(battery?.roundTripEfficiency ?? 1)
  const floor = Math.min(reserveKwh, capacity)
  const startSoc = Math.max(floor, capacity / 2)
  let soc = startSoc
  for (let h = 0; h < HOURS; h++) {
    const dc = pvDcKwh[h], load = loadKwh[h]
    const solarToLoad = Math.min(load, dc * efficiency, acPowerKw)
    let spareDc = Math.max(0, dc - solarToLoad / efficiency)
    const charge = Math.min(spareDc, power, (capacity - soc) / oneWay)
    soc += charge * oneWay
    spareDc -= charge
    const spareAc = acPowerKw - solarToLoad
    const exported = grid ? Math.min(spareDc * efficiency, spareAc) : 0
    const shortfall = load - solarToLoad
    const discharge = charge > 0 ? 0 : Math.max(0, Math.min((soc - floor) * oneWay, power, shortfall / efficiency, spareAc / efficiency))
    soc -= discharge / oneWay
    const batteryToLoad = discharge * efficiency
    const rest = Math.max(0, shortfall - batteryToLoad)
    out.solarToLoad[h] = solarToLoad
    out.batteryToLoad[h] = batteryToLoad
    out.exported[h] = exported
    out[grid ? 'imported' : 'unserved'][h] = rest
    out.charge[h] = charge
    out.discharge[h] = discharge
    out.curtailedDc[h] = Math.max(0, spareDc - exported / efficiency)
    out.soc[h] = soc
  }
  return { ...out, startSoc, endSoc: soc }
}

const sum = list => list.reduce((a, b) => a + b, 0)

/** Yearly totals of a dispatch, in kWh. */
export function totals(flows, { usableKwh = 0 } = {}) {
  const t = Object.fromEntries(['solarToLoad', 'batteryToLoad', 'exported', 'imported', 'unserved', 'charge', 'discharge', 'curtailedDc'].map(k => [k, sum(flows[k])]))
  const served = t.solarToLoad + t.batteryToLoad
  const load = served + t.imported + t.unserved
  const delivered = served + t.exported
  return {
    ...t, load, served, delivered,
    selfSufficiency: load > 0 ? served / load : 0,
    selfConsumption: delivered > 0 ? served / delivered : 0,
    cyclesPerYear: usableKwh > 0 ? t.discharge / usableKwh : 0,
  }
}
