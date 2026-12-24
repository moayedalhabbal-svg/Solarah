import { record } from './sources.js'
import { INSTALLER_QUOTES } from './installerQuotes.js'

// Installed price of a complete rooftop system without a battery, per kW of panels.
// Each entry applies up to `upToKw`. Low, mid and high stay in the source currency.
const band = (upToKw, low, mid, high, currency, source, confidence, note) => Object.freeze({
  upToKw, currency,
  low: record(low, `${currency}/kW`, source, confidence, note),
  mid: record(mid, `${currency}/kW`, source, confidence, note),
  high: record(high, `${currency}/kW`, source, confidence, note),
})

const EG_HOME = 'Range of three published 2026 price guides for 5 to 10 kW. Guides quoting 8,000 to 19,000 EGP/kW were left out because they do not say what is included. The mid value is the middle of the range.'
const EG_BUSINESS = 'One published 2026 range. The mid value is the middle of the range.'
const PVPS_HOME = 'Most European and Asian markets, 2025. National figures are not harmonised. The mid value is the middle of the range.'
const PVPS_BUSINESS = 'Many European and Asian markets, 2025, commercial and industrial. The mid value is the middle of the range.'
const NOT_COVERED = ' This country is not in the source, so treat it as a rough guide and get local quotes.'
const LBNL = 'Median with 20th and 80th percentiles read from a chart, systems installed in 2025.'

const PV_COSTS = {
  egypt: [
    band(20, 30000, 42000, 54000, 'EGP', 'egyptHomeCost', 'low', EG_HOME),
    band(Infinity, 30000, 37500, 45000, 'EGP', 'egyptBusinessCost', 'low', EG_BUSINESS),
  ],
  pvps: [
    band(20, 1000, 1500, 2000, 'USD', 'pvps2026', 'medium', PVPS_HOME),
    band(Infinity, 600, 800, 1000, 'USD', 'pvps2026', 'medium', PVPS_BUSINESS),
  ],
  us: [
    band(10, 2900, 3700, 5000, 'USD', 'lbnl2026', 'high', LBNL),
    band(20, 2500, 3100, 4300, 'USD', 'lbnl2026', 'high', LBNL),
    band(50, 2350, 3000, 4050, 'USD', 'lbnl2026', 'high', LBNL),
    band(100, 2200, 2800, 3900, 'USD', 'lbnl2026', 'high', LBNL),
    band(250, 2050, 2600, 3750, 'USD', 'lbnl2026', 'high', LBNL),
    band(Infinity, 1900, 2300, 3400, 'USD', 'lbnl2026', 'high', LBNL),
  ],
  other: [
    band(20, 1000, 1500, 2000, 'USD', 'pvps2026', 'low', PVPS_HOME + NOT_COVERED),
    band(Infinity, 600, 800, 1000, 'USD', 'pvps2026', 'low', PVPS_BUSINESS + NOT_COVERED),
  ],
}

// Installed battery price per usable kWh.
const battery = (low, mid, high, currency, source, note) => {
  const at = value => record(value, `${currency}/kWh`, source, 'low', note)
  return Object.freeze({ currency, low: at(low), mid: at(mid), high: at(high) })
}
const EGYPT_BATTERY = battery(6000, 9000, 12000, 'EGP', 'egyptBatteryCost', 'From 30,000 to 60,000 EGP for a 5 kWh lithium battery.')
const OTHER_BATTERY = battery(700, 1000, 1300, 'USD', 'usBatteryCost', 'United States installed prices, 2026. Hardware is often cheaper elsewhere.')

export const COST_ASSUMPTIONS = Object.freeze({
  omUsdPerKwYear: Object.freeze({
    oecd: record(21.26, 'USD/kW/year', 'irena2025', 'medium', 'IRENA all-in value for large plants in OECD countries. Small roofs can cost more per kW.'),
    other: record(11.23, 'USD/kW/year', 'irena2025', 'medium', 'IRENA all-in value for large plants outside the OECD. Small roofs can cost more per kW.'),
  }),
  inverterReplacementShare: record(0.12, 'share of PV cost', null, 'unverified', 'One inverter replacement as a share of the installed PV price.'),
  inverterLifeYears: record(12, 'years', null, 'unverified', 'Typical planning value. Warranties are usually 5 to 10 years.'),
})

// One-time utility fees for connecting solar, in local currency.
// The circular also lists 3,000 or 5,000 EGP for repeating a measurement, due only if the first one fails.
const EGYPT_FEE_LIMIT_KW = 500
const egyptFee = (value, note) => record(value, 'EGP', 'egypteraCirc4', 'high', `Fee for studying the technical file and measurements, ${note}. The two-way meter costs extra.`)
const EGYPT_FEES = Object.freeze({ small: egyptFee(4000, 'up to 500 kW'), large: egyptFee(30000, 'above 500 kW') })
export const connectionFee = ({ code }, acPowerKw) => (code === 'EG' ? EGYPT_FEES[acPowerKw > EGYPT_FEE_LIMIT_KW ? 'large' : 'small'] : null)

const MIN_QUOTES = 3
const median = sorted => {
  const m = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2
}

function fromQuotes(country, sector, quotes) {
  const matching = quotes.filter(q => q.country === country && q.sector === sector && !q.batteryKwh && q.pvPowerKw > 0)
  const { currency } = matching[0] ?? {}
  if (matching.length < MIN_QUOTES || matching.some(q => q.currency !== currency)) return null
  const perKw = matching.map(q => q.totalPrice / q.pvPowerKw).sort((a, b) => a - b)
  const at = value => Object.freeze({ value, unit: `${currency}/kW`, source: null, confidence: 'quotes', note: `From ${matching.length} real installer quotes.` })
  return { currency, low: at(perKw[0]), mid: at(median(perKw)), high: at(perKw.at(-1)) }
}

export function pvCostPerKw({ code, group }, sector, pvPowerKw, quotes = INSTALLER_QUOTES) {
  return fromQuotes(code, sector, quotes) ?? PV_COSTS[group].find(b => pvPowerKw <= b.upToKw)
}

export const batteryCostPerKwh = ({ group }) => (group === 'egypt' ? EGYPT_BATTERY : OTHER_BATTERY)

const OECD = new Set(['DE', 'GB', 'ES', 'IT', 'FR', 'NL', 'US', 'CA', 'AU'])
export const omCostPerKwYear = ({ code }) => COST_ASSUMPTIONS.omUsdPerKwYear[OECD.has(code) ? 'oecd' : 'other']
