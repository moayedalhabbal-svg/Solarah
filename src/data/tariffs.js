// Electricity tariffs by country and customer type.
//
// A tariff has dated versions. Each version is a list of schedules, and the month's total
// consumption picks one schedule: the first whose `upTo` is not exceeded. Its blocks are then
// charged progressively. This describes both ordinary brackets and rules where crossing a
// threshold reprices every unit from zero, as in Egypt.
//
//   schedule = { upTo: kWh per month, blocks: [[upTo, rate], ...], fixed: money per month }
//
// Rates are in local currency per kWh. `tax` multiplies the energy charge and is null when the
// source does not say whether tax is included. Null tariffs mean: ask the user for a price.
import { SOURCES } from './sources.js'

const INF = Infinity
/** Ordinary progressive brackets with one fixed charge. */
const progressive = (blocks, fixed = 0) => [{ upTo: INF, blocks, fixed }]
const flat = (rate, fixed = 0) => progressive([[INF, rate]], fixed)

function tariff({ versions, source, year, confidence, tax = 0, note = '' }) {
  if (!SOURCES[source]) throw new Error(`Unknown tariff source: ${source}`)
  return Object.freeze({ versions: versions.map(v => ({ validFrom: '2000-01-01', ...v })), source, year, confidence, tax, note })
}

const EG_HOME = [
  { upTo: 50, blocks: [[50, 0.68]], fixed: 1 },
  { upTo: 100, blocks: [[50, 0.68], [100, 0.98]], fixed: 2 },
  { upTo: 200, blocks: [[INF, 1.15]], fixed: 6 },
  { upTo: 350, blocks: [[200, 1.15], [350, 1.73]], fixed: 11 },
  { upTo: 650, blocks: [[200, 1.15], [350, 1.73], [650, 2.14]], fixed: 15 },
  { upTo: 1000, blocks: [[INF, 2.41]], fixed: 25 },
  { upTo: INF, blocks: [[INF, 2.74]], fixed: 40 },
]

// The 0.03 EGP/kWh consumption stamp applies to commercial users, 0.0006 to industry.
const EG_COMMERCIAL = [
  { upTo: 100, blocks: [[INF, 1.65]], fixed: 5 },
  { upTo: 250, blocks: [[INF, 2.19]], fixed: 15 },
  { upTo: 600, blocks: [[INF, 2.67]], fixed: 20 },
  { upTo: 1000, blocks: [[600, 2.67], [1000, 2.77]], fixed: 25 },
  { upTo: INF, blocks: [[INF, 2.82]], fixed: 40 },
]

const MA_HOME = [
  { upTo: 150, blocks: [[100, 0.9010], [150, 1.0732]], fixed: 0 },
  { upTo: 200, blocks: [[INF, 1.0732]], fixed: 0 },
  { upTo: 300, blocks: [[INF, 1.1676]], fixed: 0 },
  { upTo: 500, blocks: [[INF, 1.3817]], fixed: 0 },
  { upTo: INF, blocks: [[INF, 1.5958]], fixed: 0 },
]

// DEWA slabs plus the December 2026 fuel surcharge of 0.06 AED/kWh.
const AE_SLABS = progressive([[2000, 0.29], [4000, 0.34], [6000, 0.38], [INF, 0.44]])

const eurostat = (home, business) => ({
  residential: tariff({ versions: [{ schedules: flat(home) }], source: 'eurostatHome', year: 2026, confidence: 'high',
    note: 'National average for 2,500 to 4,999 kWh a year, all taxes included. It includes fixed charges, which solar does not remove, so savings are slightly overstated.' }),
  commercial: tariff({ versions: [{ schedules: flat(business) }], source: 'eurostatBusiness', year: 2026, confidence: 'high',
    note: 'National average for 20 to 499 MWh a year, excluding recoverable taxes.' }),
  industrial: tariff({ versions: [{ schedules: flat(business) }], source: 'eurostatBusiness', year: 2026, confidence: 'medium',
    note: 'Uses the 20 to 499 MWh a year band. Larger sites usually pay less: enter your own price.' }),
})

export const TARIFFS = Object.freeze({
  EG: {
    residential: tariff({ versions: [{ schedules: EG_HOME }], source: 'egypteraAug26', year: 2026, confidence: 'medium', tax: null,
      note: 'April 2026 rates from the regulator plus the August 2026 increases. The result matches all 12 bills printed in the regulator\'s statement. Several newspapers printed different rates (0.87, 1.06, 1.74, 2.18, 2.35, 2.89), which do not match those bills.' }),
    commercial: tariff({ versions: [{ schedules: EG_COMMERCIAL }], source: 'egypteraApr26', year: 2026, confidence: 'high', tax: null,
      note: 'Low-voltage shops and offices, including the 0.03 EGP/kWh consumption stamp. Unchanged in August 2026.' }),
    industrial: tariff({ versions: [{ schedules: flat(2.7406, 15) }], source: 'egypteraApr26', year: 2026, confidence: 'high', tax: null,
      note: 'Low voltage (380 V). Medium voltage pays 2.55 EGP/kWh.' }),
  },
  SA: {
    residential: tariff({ versions: [
      { schedules: progressive([[6000, 0.18], [INF, 0.30]]) },
      { validFrom: '2027-01-01', schedules: progressive([[6000, 0.21], [INF, 0.33]]) },
    ], source: 'saudi2027', year: 2026, confidence: 'medium', tax: 0.15, note: 'New rates apply from 1 January 2027.' }),
    commercial: tariff({ versions: [
      { schedules: progressive([[6000, 0.22], [INF, 0.32]]) },
      { validFrom: '2027-01-01', schedules: progressive([[6000, 0.25], [INF, 0.35]]) },
    ], source: 'saudi2027', year: 2026, confidence: 'medium', tax: 0.15, note: 'New rates apply from 1 January 2027.' }),
    industrial: tariff({ versions: [
      { schedules: flat(0.20) },
      { validFrom: '2027-01-01', schedules: flat(0.23) },
    ], source: 'saudi2027', year: 2026, confidence: 'medium', tax: 0.15, note: 'New rates apply from 1 January 2027.' }),
  },
  AE: {
    residential: tariff({ versions: [{ schedules: AE_SLABS }], source: 'dewaSlab', year: 2026, confidence: 'high', tax: 0.05,
      note: 'Dubai (DEWA), with the December 2026 fuel surcharge. Other emirates and UAE nationals pay different rates.' }),
    commercial: tariff({ versions: [{ schedules: AE_SLABS }], source: 'dewaSlab', year: 2026, confidence: 'high', tax: 0.05,
      note: 'Dubai (DEWA), with the December 2026 fuel surcharge. Other emirates differ.' }),
    industrial: null,
  },
  JO: {
    residential: tariff({ versions: [{ schedules: progressive([[1000, 0.120], [INF, 0.150]]) }], source: 'jordan', year: 2022, confidence: 'high', tax: null,
      note: 'Unsubsidised household rate. A home on the subsidised rate (0.050, 0.100, 0.200 JOD) loses it if its solar inverter is larger than single-phase 16 A, so the unsubsidised rate is used.' }),
    commercial: tariff({ versions: [{ schedules: progressive([[2000, 0.120], [INF, 0.152]]) }], source: 'jordan', year: 2022, confidence: 'high', tax: null }),
    industrial: tariff({ versions: [{ schedules: progressive([[10000, 0.060], [INF, 0.068]]) }], source: 'jordan', year: 2022, confidence: 'high', tax: null,
      note: 'Small industry up to 200 kW.' }),
  },
  MA: {
    residential: tariff({ versions: [{ schedules: MA_HOME }], source: 'morocco', year: 2026, confidence: 'medium',
      note: 'Taxes included. Up to 150 kWh a month is progressive; above that every unit is charged at the band price.' }),
    commercial: null,
    industrial: null,
  },
  DE: eurostat(0.3618, 0.2366),
  ES: eurostat(0.2509, 0.1631),
  FR: eurostat(0.2485, 0.2049),
  IT: eurostat(0.3142, 0.2575),
  NL: eurostat(0.2440, 0.2693),
  GB: {
    residential: tariff({ versions: [
      { schedules: flat(0.2632) },
      { validFrom: '2027-01-01', schedules: flat(0.3269) },
    ], source: 'ofgemCap', year: 2026, confidence: 'medium', note: 'Price cap unit rate, average across regions. Changes every three months.' }),
    commercial: tariff({ versions: [{ schedules: flat(0.3202) }], source: 'desnz341', year: 2026, confidence: 'high',
      note: 'Small non-domestic users, Q3 2026, with Climate Change Levy, without VAT.' }),
    industrial: tariff({ versions: [{ schedules: flat(0.2491) }], source: 'desnz341', year: 2026, confidence: 'high',
      note: 'Medium non-domestic users, Q3 2026, with Climate Change Levy, without VAT.' }),
  },
  US: {
    residential: tariff({ versions: [{ schedules: flat(0.1864) }], source: 'eia', year: 2026, confidence: 'high', note: 'National average. State prices differ by a factor of three.' }),
    commercial: tariff({ versions: [{ schedules: flat(0.1406) }], source: 'eia', year: 2026, confidence: 'high', note: 'National average. State prices differ widely.' }),
    industrial: tariff({ versions: [{ schedules: flat(0.0916) }], source: 'eia', year: 2026, confidence: 'high', note: 'National average. State prices differ widely.' }),
  },
  CA: {
    residential: tariff({ versions: [{ schedules: progressive([[1000, 0.112], [INF, 0.132]]), summer: progressive([[600, 0.112], [INF, 0.132]]) }],
      source: 'oeb', year: 2026, confidence: 'medium', tax: null, note: 'Ontario tiered energy price only. Delivery charges, tax and the provincial rebate are not included.' }),
    commercial: tariff({ versions: [{ schedules: progressive([[750, 0.112], [INF, 0.132]]) }],
      source: 'oeb', year: 2026, confidence: 'medium', tax: null, note: 'Ontario small business tiered energy price only.' }),
    industrial: null,
  },
  PK: {
    residential: tariff({ versions: [{ schedules: progressive([[100, 22.44], [200, 28.91], [300, 33.10], [400, 36.46], [500, 38.95], [600, 40.22], [700, 41.85], [INF, 47.20]]) }],
      source: 'nepra', year: 2026, confidence: 'medium', tax: null,
      note: 'Unprotected household rates, charged progressively. Real bills limit the benefit of lower slabs and add monthly fuel adjustments and taxes, so they are higher.' }),
    commercial: tariff({ versions: [{ schedules: flat(37.44, 1000) }], source: 'nepra', year: 2026, confidence: 'high', tax: null, note: 'A-2 under 5 kW. Larger connections pay 39.76 plus a charge per kW.' }),
    industrial: tariff({ versions: [{ schedules: flat(26.16) }], source: 'nepra', year: 2026, confidence: 'high', tax: null, note: 'B-2, 400 V. The charge per kW is not included because solar does not remove it.' }),
  },
  NG: {
    residential: tariff({ versions: [{ schedules: flat(209.50) }], source: 'nerc', year: 2026, confidence: 'high', tax: null, note: 'Band A (20 hours of supply a day). Band B is 61.00, C 48.53, D 32.48 and E 32.44 NGN/kWh.' }),
    commercial: tariff({ versions: [{ schedules: flat(209.50) }], source: 'nerc', year: 2026, confidence: 'high', tax: null, note: 'Band A. Lower bands pay much less.' }),
    industrial: tariff({ versions: [{ schedules: flat(209.50) }], source: 'nerc', year: 2026, confidence: 'high', tax: null, note: 'Band A maximum demand. Lower bands pay much less.' }),
  },
  ZA: {
    residential: tariff({ versions: [{ schedules: flat(3.5556) }], source: 'eskom', year: 2026, confidence: 'high', note: 'Eskom Homepower, VAT included: energy, ancillary and network demand charges. Municipal customers pay different rates.' }),
    commercial: tariff({ versions: [{ schedules: flat(3.0422) }], source: 'eskom', year: 2026, confidence: 'high', note: 'Eskom Businessrate 1 to 3, VAT included, all charges per kWh.' }),
    industrial: null,
  },
  AU: { residential: null, commercial: null, industrial: null },
  IN: { residential: null, commercial: null, industrial: null },
  KE: { residential: null, commercial: null, industrial: null },
  OTHER: { residential: null, commercial: null, industrial: null },
})

/** A tariff made from a price the user typed. */
export function userTariff(pricePerKwh) {
  return Object.freeze({
    versions: [{ validFrom: '2000-01-01', schedules: flat(pricePerKwh) }],
    source: null, year: null, confidence: 'user', tax: 0, note: 'Price entered by you.',
  })
}
