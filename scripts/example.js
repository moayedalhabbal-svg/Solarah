// The worked example on the landing page: a home in Cairo that pays 1,500 EGP a month (reference case G).
import { readFileSync } from 'node:fs'
import { CITIES } from '../src/data/cities.js'
import { unpack } from '../src/data/nasaPower.js'
import { TARIFFS } from '../src/data/tariffs.js'
import { computeDesign } from '../src/engine/design.js'
import { DEFAULT_ANSWERS, encodeAnswers, placeFromCity, toEngineInputs } from '../src/lib/answers.js'

const DATE = '2026-12-24'
const BILL = 1500
const some = (object, keys) => Object.fromEntries(keys.map(k => [k, object[k]]))
/** Six significant figures: more than is ever shown, and small in the file. */
const short = value => (typeof value === 'number' ? (Math.abs(value) < 1e-9 ? 0 : Number(value.toPrecision(6)))
  : Array.isArray(value) ? value.map(short)
    : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, short(v)])) : value)

/** Only the parts of the design that the landing page draws. */
export function example() {
  const place = placeFromCity(CITIES.find(c => c.id === 'cairo'))
  const answers = { ...DEFAULT_ANSWERS, place, country: place.country, bill: String(BILL) }
  const year = unpack(JSON.parse(readFileSync(new URL('../public/data/cities/cairo.json', import.meta.url))))
  const d = computeDesign(toEngineInputs(answers), { resource: { ...year, lat: place.lat }, date: DATE })
  const bounds = r => some(r, ['capex', 'annualSaving', 'simplePaybackYears', 'annualYieldKwh'])
  return short({
    bill: BILL, link: `/system-design?d=${encodeAnswers(answers)}`,
    tariffCountries: Object.values(TARIFFS).filter(c => c.residential).length,
    design: {
      ...some(d, ['engineVersion', 'date', 'systemType', 'pvPowerKw', 'panelCount', 'verdict', 'battery', 'offGrid', 'batteryLeftOut']),
      inverter: some(d.inverter, ['acPowerKw']), array: some(d.array, ['requestedPanels']),
      finance: some(d.finance, ['currency', 'capex', 'annualSaving', 'simplePaybackYears', 'npv', 'irr', 'years', 'discountRate', 'lcoePerKwh']),
      energy: { ...some(d.energy, ['selfSufficiency', 'selfConsumption', 'annualYieldKwh', 'exportedKwh']), monthly: some(d.energy.monthly, ['solarToLoad', 'batteryToLoad', 'imported', 'unserved', 'exported']), typicalDays: { 5: d.energy.typicalDays[5] } },
      demand: some(d.demand, ['monthlyKwh']), emissions: some(d.emissions, ['tonnesPerYear']),
      range: { low: bounds(d.range.low), high: bounds(d.range.high) },
    },
  })
}
