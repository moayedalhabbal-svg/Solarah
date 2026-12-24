// The way from a design to a working system, for this size, country and type.
// Each point is { id, values, source }. A point without a source is general advice, not a rule.
// Only stated deadlines are shown. Nobody can know how long a survey or a delivery takes.
import { GRID_STUDY_KW } from '../engine/limits.js'
import { listStrings } from '../engine/plan.js'

const UK_SINGLE_PHASE_KW = 3.68, UK_THREE_PHASE_KW = 11.04
const EG_PEAK_LOAD_FILE_KW = 10, EG_MAINTENANCE_KW = 100

/** Points about permission before work and connection after it, by country. Source ids are in src/data/sources.js. */
const COUNTRY_RULES = {
  EG: ({ kw }) => ({
    permission: [
      ['egCompany', 'egypteraCirc4'],
      [kw < EG_PEAK_LOAD_FILE_KW ? 'egFileSmall' : kw <= GRID_STUDY_KW ? 'egFileMedium' : 'egFileLarge', 'egypteraCirc4'],
      ['egLocal', 'egypteraCirc4'],
      [kw <= GRID_STUDY_KW ? 'egFeeSmall' : 'egFeeLarge', 'egypteraCirc4'],
      ['egStart', 'egypteraCirc4'],
    ],
    connection: [['egInspect', 'egypteraCirc4'], ['egMeter', 'egypteraCirc4']],
    upkeep: [[kw >= EG_MAINTENANCE_KW ? 'egMaintain' : 'egMonitor', 'egypteraCirc4']],
  }),
  AE: () => ({
    permission: [['aeContractor', 'dewaProcess'], ['aeDesign', 'dewaProcess'], ['aeOther', null]],
    connection: [['aeInspect', 'dewaProcess']],
  }),
  GB: ({ kw, phases, units }) => {
    const small = kw <= (phases === 3 ? UK_THREE_PHASE_KW : UK_SINGLE_PHASE_KW) && units === 1
    return { permission: [[small ? 'gbNotify' : 'gbApply', 'walesGrid']], connection: [['gbReport', 'walesGrid']] }
  },
  DE: ({ battery }) => ({
    permission: [['askUtility', null]],
    connection: [['deRegister', 'mastr'], ...(battery ? [['deBattery', 'mastr']] : [])],
  }),
}

export function roadmap(design, f) {
  const { site, inverter, array, module, battery, electrical, systemType, energy } = design
  const lengths = [...new Set(listStrings(design).map(s => s.panels))].sort((a, b) => a - b)
  const kw = inverter.acPowerKw
  const point = (id, source = null, values = {}) => ({ id, source, values })
  const local = systemType === 'offGrid' ? null : COUNTRY_RULES[site.country.code]?.({ kw, phases: site.phases, units: inverter.units, battery }) ?? {}
  const rules = stage => (local?.[stage] ?? []).map(([id, source]) => point(id, source))

  const steps = [
    { id: 'survey', points: [
      point('measure'),
      point(array.surface === 'ground' ? 'ground' : 'strength', null, { kg: f.num(array.weightKg) }),
      point('board', null, { amps: f.amps((electrical.mainAc ?? electrical.inverterAc).breakerA, 0) }),
    ] },
    { id: 'quotes', points: [point('three'), point('substitute', null, { panels: lengths.length > 1 ? `${lengths[0]}–${lengths.at(-1)}` : f.num(lengths[0]) })] },
    { id: 'permission', points: [
      ...(systemType === 'offGrid' ? [point('noGrid')] : local.permission ? rules('permission') : [point('unknown')]),
      point('building'),
    ] },
    { id: 'install', points: [
      point('qualified', 'smaPeople'), point('torque', 'jinkoManual'), point('dry', 'jinkoManual'), point('click', 'jinkoManual'), point('drawings'),
    ] },
    { id: 'test', points: [
      point('tests', 'iec62446'),
      point('expected', null, { panels: f.num(lengths.at(-1)), volts: f.volts(lengths.at(-1) * module.voc) }),
      point('papers'),
    ] },
  ]
  if (systemType !== 'offGrid') steps.push({ id: 'connection', points: [...rules('connection'), point('wait')] })
  steps.push({ id: 'upkeep', points: [point('compare', null, { kwh: f.kwh(energy.annualYieldKwh) }), point('clean', 'jinkoManual'), ...rules('upkeep')] })
  return steps
}

/** How to make an inverter safe, in SMA's order. The first and last lines are about the panels themselves. */
export const ISOLATION_STEPS = ['breaker', 'switch', 'lights', 'clamp', 'unplug', 'prove']
