// Chooses real inverters and a valid string layout for a number of panels.
import { INVERTERS } from '../data/equipment.js'
import { layoutStrings } from './strings.js'

export const DC_AC_RANGE = [1.0, 1.3]
const IDEAL_RATIO = 1.15
const HARD_MAX_RATIO = 1.5
// More battery inverters than this in parallel is a job for a commercial storage system.
export const MAX_HYBRID_UNITS = 6
const MAX_SINGLE_PHASE_UNITS = 3

function split(panelCount, units, layoutFor) {
  const layouts = []
  for (let i = 0; i < units; i++) {
    const layout = layoutFor(Math.floor(panelCount / units) + (i < panelCount % units ? 1 : 0))
    if (!layout) return null
    layouts.push(layout)
  }
  return layouts
}

/**
 * Best inverter set for up to `panelCount` panels, or null when nothing in the library fits.
 * `needs` is 'grid', 'battery' or 'offGrid'. `minAcKw` is the least output the loads need.
 */
export function chooseInverter({ panelCount, module, phases, needs, temps, minAcKw = 0 }) {
  let best = null
  for (const inverter of INVERTERS) {
    if (inverter.phases !== phases) continue
    if (needs === 'grid' ? inverter.batteryV : !inverter.batteryV) continue
    if (needs === 'offGrid' && !inverter.backup.offGrid) continue
    const arrayKw = panelCount * module.powerW / 1000
    const unitLimit = Math.min(needs === 'grid' ? Infinity : MAX_HYBRID_UNITS, phases === 1 ? MAX_SINGLE_PHASE_UNITS : Infinity)
    const first = Math.max(1, Math.ceil(arrayKw / (inverter.acPowerKw * HARD_MAX_RATIO)), Math.ceil(minAcKw / inverter.acPowerKw - 1e-9))
    const last = Math.min(unitLimit, Math.max(first, Math.ceil(arrayKw / (inverter.acPowerKw * DC_AC_RANGE[0]))))
    const cache = new Map()
    const layoutFor = n => {
      if (!cache.has(n)) cache.set(n, layoutStrings(n, module, inverter, temps))
      return cache.get(n)
    }
    for (let units = first; units <= last; units++) {
      const layouts = split(panelCount, units, layoutFor)
      if (!layouts) continue
      const panels = layouts.reduce((sum, l) => sum + l.panels, 0)
      const dcAcRatio = panels * module.powerW / 1000 / (units * inverter.acPowerKw)
      const outside = Math.max(0, DC_AC_RANGE[0] - dcAcRatio, 3 * (dcAcRatio - DC_AC_RANGE[1]))
      const score = 5 * (panelCount - panels) / panelCount + outside + 0.2 * Math.abs(dcAcRatio - IDEAL_RATIO) + 0.02 * (units - 1)
      if (!best || score < best.score) best = { score, choice: { inverter, units, layouts, panelCount: panels, dcAcRatio, acPowerKw: units * inverter.acPowerKw } }
    }
  }
  if (!best) return null
  const { choice } = best
  const [low, high] = DC_AC_RANGE
  const ratioReason = choice.dcAcRatio >= low && choice.dcAcRatio <= high ? 'normal'
    : choice.dcAcRatio > high ? 'large'
      : minAcKw > choice.panelCount * module.powerW / 1000 ? 'loadDecides' : 'smallestAvailable'
  return { ...choice, ratioReason }
}
