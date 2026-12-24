// Series and parallel arrangement of panels, from datasheet limits only.
//
// Cold voltage: Voc x (1 + betaVoc x (Tmin - 25)), Tmin the lowest air temperature on record.
// Hot voltage:  Vmp x (1 + gammaPmax x (Tcell - 25)). Datasheets rarely give a Vmp
//               coefficient. The power coefficient is slightly larger, so this is cautious.
// Short-circuit current is raised by 1.25 for sunlight above 1,000 W/m² (IEC 62548).
import { CABLE_RULES } from '../data/cables.js'

const STC_C = 25

export const coldVoc = (module, minC) => module.voc * (1 + module.tempCoeffVoc * (minC - STC_C))
export const coldVmp = (module, minC) => module.vmp * (1 + module.tempCoeffVoc * (minC - STC_C))
export const hotVmp = (module, cellC) => module.vmp * (1 + module.tempCoeffPmax * (cellC - STC_C))
const hotVoc = (module, cellC) => module.voc * (1 + module.tempCoeffVoc * (cellC - STC_C))

/** Fewest and most panels in one string. `max < min` means the pair does not work. */
export function seriesLimits(module, inverter, { recordMinC, maxCellC }) {
  const max = Math.min(
    Math.floor(Math.min(inverter.maxDcV, module.maxSystemV) / coldVoc(module, recordMinC)),
    Math.floor(inverter.mpptMaxV / coldVmp(module, recordMinC)),
  )
  const min = Math.max(
    Math.ceil(inverter.mpptMinV / hotVmp(module, maxCellC)),
    Math.ceil(inverter.startV / hotVoc(module, maxCellC)),
  )
  return { min, max }
}

/** Parallel strings each tracker accepts, limited by terminals, running and fault current. */
export const parallelLimits = (module, inverter) => inverter.stringsPerMppt.map((terminals, i) => Math.min(
  terminals,
  Math.floor(inverter.maxInputA[i] / module.imp),
  Math.floor(inverter.maxShortCircuitA[i] / (module.isc * CABLE_RULES.currentMargin.value)),
))

/** Trackers that can together hold `wanted` strings, or the most below it. */
function pickTrackers(counts, wanted) {
  let best = { sum: 0, picked: new Set() }
  const reach = new Map([[0, new Set()]])
  counts.forEach((count, i) => {
    if (!count) return
    for (const [sum, picked] of [...reach]) {
      const next = sum + count
      if (next > wanted || reach.has(next)) continue
      const set = new Set(picked).add(i)
      reach.set(next, set)
      if (next > best.sum) best = { sum: next, picked: set }
    }
  })
  return best
}

/**
 * Best arrangement of up to `panelCount` panels on one inverter, or null.
 * Strings on the same tracker are always the same length. Panels that do not fit are left out.
 */
export function layoutStrings(panelCount, module, inverter, temps) {
  const { min, max } = seriesLimits(module, inverter, temps)
  const capacity = parallelLimits(module, inverter)
  const allowed = inverter.maxPvKw === null ? Infinity : Math.floor(inverter.maxPvKw * 1000 / module.powerW + 1e-9)
  const wanted = Math.min(panelCount, allowed)
  const mostStrings = capacity.reduce((a, b) => a + b, 0)
  if (max < min || mostStrings === 0 || wanted < min) return null
  let best = null
  for (let strings = 1; strings <= mostStrings; strings++) {
    const length = Math.min(max, Math.floor(wanted / strings))
    if (length < min) break
    const counts = capacity.map(() => 0)
    for (let left = strings; left > 0;) {
      for (let i = 0; i < counts.length && left > 0; i++) if (counts[i] < capacity[i]) { counts[i]++; left-- }
    }
    const longer = length < max ? pickTrackers(counts, wanted - strings * length) : { sum: 0, picked: new Set() }
    const panels = strings * length + longer.sum
    if (!best || panels > best.panels) {
      best = {
        panels, strings,
        trackers: counts.flatMap((count, i) => (count ? [{ tracker: i + 1, strings: count, modulesPerString: length + (longer.picked.has(i) ? 1 : 0) }] : [])),
      }
    }
  }
  const longest = Math.max(...best.trackers.map(t => t.modulesPerString))
  const shortest = Math.min(...best.trackers.map(t => t.modulesPerString))
  return {
    ...best, seriesMin: min, seriesMax: max,
    coldVocV: longest * coldVoc(module, temps.recordMinC), hotVmpV: shortest * hotVmp(module, temps.maxCellC),
    ratedVmpV: longest * module.vmp,
    maxParallel: Math.max(...best.trackers.map(t => t.strings)),
  }
}
