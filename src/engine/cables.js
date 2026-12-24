// Cable, breaker and protection sizes.
//
// DC:           dV = 2 x L x I x r            (r in ohm per metre at 90 °C, which is rho / A)
// Single-phase: dV = 2 x L x I x (R cos phi + X sin phi)
// Three-phase:  dV = sqrt(3) x L x I x (R cos phi + X sin phi)
// A cable passes when its rating, after temperature correction, is at least the breaker
// rating (or 1.25 x Isc on strings), and its voltage drop is within the target.
import { AC_CABLES, BREAKER_SIZES_A, CABLE_RULES, DC_CABLES } from '../data/cables.js'

const COS_PHI = 1
const MIN_STRING_MM2 = 4
const MAX_PARALLEL = 8

export const nextBreaker = amps => BREAKER_SIZES_A.find(size => size >= amps - 1e-9) ?? null

/** Linear between table points, held at the ends. */
export function airTemperatureFactor(airC) {
  const table = AC_CABLES.airTemperature
  if (airC <= table[0][0]) return table[0][1]
  const i = table.findIndex(([t]) => airC <= t)
  if (i === -1) return table.at(-1)[1]
  const [t0, f0] = table[i - 1], [t1, f1] = table[i]
  return f0 + (f1 - f0) * (airC - t0) / (t1 - t0)
}

function pick(rows, { ratingA, factor, dropFor, maxDrop, minMm2 = 0, maxRuns = 1 }) {
  for (let runs = 1; runs <= maxRuns; runs++) {
    for (const [sizeMm2, ohmPerKm, tableA] of rows) {
      const capacityA = tableA * factor * runs
      const drop = dropFor(ohmPerKm / runs)
      if (sizeMm2 >= minMm2 && capacityA >= ratingA - 1e-9 && drop <= maxDrop) return { sizeMm2, runs, capacityA, dropFraction: drop }
    }
  }
  return null
}

export function stringCable({ module, lengthM, modulesPerString }) {
  const ratingA = module.isc * CABLE_RULES.currentMargin.value
  const stringV = module.vmp * modulesPerString
  const cable = pick(DC_CABLES.rows, {
    ratingA, factor: DC_CABLES.hotRoofFactor.value, minMm2: MIN_STRING_MM2, maxDrop: CABLE_RULES.maxDcDrop.value,
    dropFor: ohmPerKm => 2 * lengthM * module.imp * ohmPerKm / 1000 / stringV,
  })
  return { lengthM, currentA: module.imp, designCurrentA: ratingA, ...(cable ?? { sizeMm2: null }) }
}

export function acCable({ currentA, phases, lengthM, airC }) {
  const breakerA = nextBreaker(currentA * CABLE_RULES.currentMargin.value)
  const volts = phases === 3 ? 400 : 230
  const path = phases === 3 ? Math.sqrt(3) : 2
  const sinPhi = Math.sqrt(1 - COS_PHI ** 2)
  const cable = breakerA && pick(phases === 3 ? AC_CABLES.threePhase : AC_CABLES.singlePhase, {
    ratingA: breakerA, factor: airTemperatureFactor(airC), maxDrop: CABLE_RULES.maxAcDrop.value, maxRuns: MAX_PARALLEL,
    dropFor: ohmPerKm => path * lengthM * currentA * (ohmPerKm * COS_PHI + CABLE_RULES.reactanceOhmPerKm.value * sinPhi) / 1000 / volts,
  })
  return { lengthM, currentA, breakerA, volts, phases, ...(cable || { sizeMm2: null, runs: null }) }
}

export function batteryCable({ battery, currentA, lengthM }) {
  const breakerA = nextBreaker(currentA * CABLE_RULES.currentMargin.value)
  const cable = pick(DC_CABLES.rows, {
    ratingA: breakerA, factor: 1, minMm2: MIN_STRING_MM2, maxRuns: 2, maxDrop: CABLE_RULES.maxBatteryDrop.value,
    dropFor: ohmPerKm => 2 * lengthM * currentA * ohmPerKm / 1000 / battery.nominalV,
  })
  return { lengthM, currentA, breakerA, ...(cable ?? { sizeMm2: null }) }
}

/**
 * String fuses are needed only when the other strings on a tracker could push more
 * current back through one string than its panels allow: (n - 1) x 1.25 x Isc.
 */
export function stringFuse(module, parallelStrings) {
  const reverseA = (parallelStrings - 1) * module.isc * CABLE_RULES.currentMargin.value
  const required = reverseA > module.maxFuseA
  const wanted = module.isc * CABLE_RULES.stringFuse.value
  const sizeA = [10, 12, 15, 16, 20, 25, 30, 32].find(a => a >= wanted) ?? null
  return { required, reverseA, limitA: module.maxFuseA, sizeA: required && sizeA <= module.maxFuseA ? sizeA : null }
}

/** Everything between the panels and the supply point, for one design. */
export function sizeElectrical({ module, choice, battery, phases, lengths, airC, coldVocV }) {
  const { inverter, units, layouts } = choice
  const shortest = Math.min(...layouts.flatMap(l => l.trackers.map(t => t.modulesPerString)))
  const parallel = Math.max(...layouts.map(l => l.maxParallel))
  // The battery can be asked for the inverter's full output at its lowest voltage.
  const batteryA = battery && Math.min(inverter.batteryMaxA, inverter.acPowerKw * 1000 / inverter.efficiency / battery.battery.minV)
  return {
    string: stringCable({ module, lengthM: lengths.dcM, modulesPerString: shortest }),
    fuse: stringFuse(module, parallel),
    inverterAc: acCable({ currentA: inverter.maxAcA, phases: inverter.phases, lengthM: lengths.acM, airC }),
    mainAc: units > 1 ? acCable({ currentA: inverter.maxAcA * units, phases, lengthM: lengths.mainM ?? lengths.acM, airC }) : null,
    battery: battery ? batteryCable({ battery: battery.battery, currentA: batteryA, lengthM: lengths.batteryM }) : null,
    dcSurge: { type: 'Type 2', minVoltageV: coldVocV },
    acSurge: { type: 'Type 2' },
    rcd: { type: 'B', note: 'Type B unless the inverter maker states in writing that another type is enough.' },
  }
}
