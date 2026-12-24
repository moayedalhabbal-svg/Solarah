import { SOURCES } from './sources.js'

// What a small solar owner gets for electricity sent to the grid.
//   netMetering  exported kWh offset imported kWh, carried forward. Leftover credit is unpaid.
//                carry: 'year' resets every 12 months, 'forever' does not.
//   payment      a price per exported kWh in local currency
//   none         zero value, used wherever a rate could not be verified
function rule({ type, price = 0, carry = null, maxKw = null, source, confidence, note, until = null }) {
  if (source !== null && !SOURCES[source]) throw new Error(`Unknown export source: ${source}`)
  return Object.freeze({ type, price, carry, maxKw, source, confidence, note, until })
}

const unverified = (note, source = null) => rule({ type: 'none', source, confidence: 'unverified', note })

export const EXPORT_RULES = Object.freeze({
  EG: rule({ type: 'netMetering', carry: 'year', source: 'egypteraCirc4', confidence: 'medium',
    note: 'Net metering is open under the February 2026 rules, with a 4,000 EGP file fee up to 500 kW, at least 25% local content and an installer approved by NREA. Surplus carries forward within the year and is not paid out, according to 2020 guidance.' }),
  AE: rule({ type: 'netMetering', carry: 'forever', source: 'dewaShams', confidence: 'high',
    note: 'Dubai (Shams Dubai). Surplus carries forward without expiry and is never paid in cash.' }),
  SA: rule({ type: 'payment', price: 0.05, source: 'saudi2027', confidence: 'low',
    note: 'Net billing. Sources give 0.05 or 0.07 SAR per kWh. The lower one is used.' }),
  GB: rule({ type: 'payment', price: 0.0505, source: 'ofgemSeg', confidence: 'high',
    note: 'Average Smart Export Guarantee rate not tied to an import contract, 2025-26. Tied offers averaged 14.48 p/kWh.' }),
  DE: rule({ type: 'payment', price: 0.0770, maxKw: 10, until: '2026-12-31', source: 'germanyEeg', confidence: 'medium',
    note: 'Feed-in rate up to 10 kWp for systems running before the end of 2026. The rules for 2027 were not confirmed, so later systems use zero.' }),
  PK: rule({ type: 'payment', price: 10, source: 'nepraProsumer', confidence: 'low',
    note: 'Net billing since February 2026. Reports give roughly 8 to 13 PKR per kWh.' }),
  NL: unverified('Net metering ends on 1 January 2027. Payment continues, but its rate was not verified, so exports count as zero.', 'dutchNetting'),
  JO: unverified('Net billing replaced net metering in 2024. The price was not verified, so exports count as zero.', 'jordanBylaw'),
  US: unverified('Rules differ by state and utility, so exports count as zero. Enter your own rate if you know it.'),
})

const DEFAULT_RULE = unverified('No verified export rate for this country, so exports count as zero.')

/** The rule that applies to a country, system size and date. A user's own price always wins. */
export function exportRuleFor(country, { pvPowerKw = 0, date = new Date().toISOString().slice(0, 10), userPrice = null } = {}) {
  if (userPrice !== null && userPrice >= 0) {
    return rule({ type: 'payment', price: userPrice, source: null, confidence: 'user', note: 'Price entered by you.' })
  }
  const found = EXPORT_RULES[country] ?? DEFAULT_RULE
  const expired = found.until && date > found.until
  const tooBig = found.maxKw && pvPowerKw > found.maxKw
  if (expired || tooBig) return unverified(found.note, found.source)
  return found
}
