// The list behind "What this is based on": every input of a design with its value and source.
import { BATTERY, FINANCE, OPTICS, SHADING } from '../data/assumptions.js'
import { AC_CABLES, DC_CABLES } from '../data/cables.js'
import { COST_ASSUMPTIONS } from '../data/costs.js'
import { RATES, RATES_DATE } from '../data/currency.js'

const USER = { source: null, confidence: 'user', note: '' }
const OURS = { source: null, confidence: 'unverified', note: '' }
const NASA = { source: 'nasaPower', confidence: 'high', note: '' }
const MODELLED = new Set(['bill', 'energy', 'floorArea'])

/** Rows of { id, value, record }. `record` has source, confidence and note. `id` is a key under `assume`. */
export function assumptionRows(design, { t, f }) {
  const { site, finance, battery, demand, array, lengths } = design
  const { records, currency } = finance
  const rows = []
  const add = (id, value, record) => rows.push({ id, value, record })
  const given = (id, value) => add(id, value, design.assumed.includes(id) ? OURS : USER)
  const band = ({ low, high, currency: from }) => `${f.money(low.value, from)} – ${f.money(high.value, from)}`

  add('weather', t('units.sun', { value: f.num(site.ghiKwhPerM2) }), NASA)
  add('recordMin', t('units.celsius', { value: f.num(site.recordMinC, 1) }), NASA)
  add('recordMax', t('units.celsius', { value: f.num(site.recordMaxC, 1) }), NASA)
  add('shading', f.percent(site.shading), Object.values(SHADING).find(s => s.value === site.shading) ?? USER)
  const model = MODELLED.has(demand.method)
  if (model && site.sector === 'industrial') add('shape', t('assume.shapeShift'), OURS)
  else if (model) add('shape', t('assume.shapeModel'), { source: 'nrelEulp', confidence: 'low', note: 'Hours from United States buildings, scaled to your use. Habits elsewhere differ.' })
  else add('shape', t('assume.shapeOwn'), USER)

  const { tariff, exportRule } = finance
  if (tariff) {
    add('price', tariff.source ? t('assume.official') : t('assume.flat', { price: f.price(tariff.versions[0].schedules[0].blocks[0][1], currency) }), tariff)
  }
  if (exportRule) add('export', t(`assume.exportTypes.${exportRule.type}`, { price: f.price(exportRule.price, currency) }), exportRule)

  add('pvCost', band(records.pv), records.pv.mid)
  if (records.battery) add('batteryCost', band(records.battery), records.battery.mid)
  if (records.connection) add('fee', f.money(records.connection.value, currency), records.connection)
  add('maintenance', f.money(finance.omPerYear, currency), records.maintenance)
  add('inverterShare', f.percent(COST_ASSUMPTIONS.inverterReplacementShare.value), COST_ASSUMPTIONS.inverterReplacementShare)
  add('inverterLife', f.years(COST_ASSUMPTIONS.inverterLifeYears.value), COST_ASSUMPTIONS.inverterLifeYears)
  if (battery) {
    add('batteryLife', f.years(battery.lifeYears), BATTERY.calendarLifeYears)
    add('batteryEfficiency', f.percent(battery.roundTripEfficiency), battery.model.roundTripEfficiency ? { source: null, url: battery.model.datasheet, confidence: 'high', note: '' } : BATTERY.roundTripFallback)
  }
  const setting = (id, value, record) => add(id, f.percent(value, 1), value === record.value ? record : USER)
  setting('discount', finance.discountRate, FINANCE.realDiscountRate)
  setting('escalation', finance.escalation, FINANCE.realTariffEscalation)
  add('degradation', f.percent(FINANCE.degradation.value, 1), FINANCE.degradation)
  add('years', f.years(finance.years), FINANCE.years)
  if (currency !== 'USD') add('rates', t('assume.rateValue', { rate: f.num(RATES[currency].value, 2), currency, date: f.date(RATES_DATE) }), { source: 'exchangeRate', confidence: 'high', note: '' })
  if (design.emissions) add('emissions', t('units.gco2', { value: f.num(design.emissions.factor.value) }), design.emissions.factor)
  if (array.mounting === 'roof') given('roofPitch', t('units.degrees', { value: f.num(array.tiltDeg) }))
  else add('tilt', t('units.degrees', { value: f.num(array.tiltDeg) }), array.tiltChosen ? OPTICS.minTiltDeg : USER)
  if (array.roof) given('setback', f.metres(array.roof.setbackM))
  add('lengths', f.list([f.metres(lengths.dcM), f.metres(lengths.acM)]), design.assumed.includes('length.dcM') || design.assumed.includes('length.acM') ? OURS : USER)
  add('dcCables', 'H1Z2Z2-K', DC_CABLES)
  add('acCables', 'CU/XLPE', AC_CABLES)
  return rows
}
