// Design checklist. Each check is { id, status, value, limit } with status pass, warn or fail.
// These are engineering checks on this design, not a score.
import { CABLE_RULES } from '../data/cables.js'
import { DC_AC_RANGE } from './inverter.js'

// Above this the utility normally asks for a grid study (Egypt: EgyptERA circular 4 of 2026).
export const GRID_STUDY_KW = 500
// The price guides start at 5 kW. Smaller systems cost more per kW than they say.
const PRICE_GUIDE_FROM_KW = 5
const SPLIT_PHASE = new Set(['US', 'CA'])

export function designChecks({ module, choice, battery, electrical, coldVocV, hotVmpV, roofLimited, backup, offGrid, finance, country, pvPowerKw }) {
  const { inverter, layouts } = choice
  const check = (id, status, value = null, limit = null) => ({ id, status, value, limit })
  const within = (value, limit) => (value <= limit ? 'pass' : 'fail')
  const seriesLimit = Math.min(inverter.maxDcV, module.maxSystemV)
  const trackerLoad = pick => Math.max(...layouts.flatMap(l => l.trackers.map(pick)))
  const drop = cable => (cable.sizeMm2 === null ? 'fail' : 'pass')
  const list = [
    check('coldVoltage', within(coldVocV, seriesLimit), coldVocV, seriesLimit),
    check('mpptWindow', hotVmpV >= inverter.mpptMinV ? 'pass' : 'fail', hotVmpV, inverter.mpptMinV),
    check('trackerCurrent', trackerLoad(t => t.strings * module.imp / inverter.maxInputA[t.tracker - 1]) <= 1 ? 'pass' : 'fail',
      trackerLoad(t => t.strings * module.imp / inverter.maxInputA[t.tracker - 1]), 1),
    check('dcAcRatio', choice.dcAcRatio >= DC_AC_RANGE[0] && choice.dcAcRatio <= DC_AC_RANGE[1] ? 'pass' : 'warn', choice.dcAcRatio, DC_AC_RANGE[1]),
    check('dcVoltageDrop', drop(electrical.string), electrical.string.dropFraction ?? null, CABLE_RULES.maxDcDrop.value),
    check('acVoltageDrop', drop(electrical.inverterAc), electrical.inverterAc.dropFraction ?? null, CABLE_RULES.maxAcDrop.value),
    check('roofFit', roofLimited ? 'warn' : 'pass'),
  ]
  if (electrical.mainAc) list.push(check('mainCable', drop(electrical.mainAc), electrical.mainAc.dropFraction ?? null, CABLE_RULES.maxAcDrop.value))
  if (battery) {
    const [low, high] = inverter.batteryV
    list.push(check('batteryVoltage', battery.battery.minV >= low && battery.battery.maxV <= high ? 'pass' : 'fail', battery.battery.nominalV, high))
  }
  if (backup) list.push(check('backup', backup.met ? 'pass' : 'fail', backup.hoursAvailable, backup.hoursWanted))
  if (offGrid) list.push(check('reliability', offGrid.met ? 'pass' : 'fail', offGrid.servedShare, offGrid.target))
  if (finance) list.push(check('payback', finance.npv > 0 ? 'pass' : finance.simplePaybackYears !== null ? 'warn' : 'fail', finance.simplePaybackYears))
  if (pvPowerKw < PRICE_GUIDE_FROM_KW) list.push(check('smallSystemPrice', 'warn', pvPowerKw, PRICE_GUIDE_FROM_KW))
  if (SPLIT_PHASE.has(country)) list.push(check('gridVoltage', 'warn'))
  if (!offGrid && choice.acPowerKw > GRID_STUDY_KW) list.push(check('gridStudy', 'warn', choice.acPowerKw, GRID_STUDY_KW))
  return list
}
