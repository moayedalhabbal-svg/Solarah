import { record } from './sources.js'

const loss = (value, note = '') => record(value, 'fraction', 'pvlibLosses', 'medium', note)

/** Loss budget, in the order it is applied. Each effect appears once. */
export const LOSSES = Object.freeze({
  soiling: loss(0.02, 'PVWatts default. Dusty sites need regular cleaning to stay near this: studies in Egypt report far higher losses without it.'),
  lid: loss(0.015, 'Light-induced loss in the first days. No separate first-year loss is added later.'),
  nameplate: loss(0.01),
  mismatch: loss(0.02),
  dcWiring: loss(0.02),
  connections: loss(0.005),
  availability: loss(0.03),
})

/** What the user can say about shading. */
export const SHADING = Object.freeze({
  none: record(0, 'fraction', null, 'unverified', 'Open site, nothing taller nearby'),
  light: loss(0.03, 'PVWatts default'),
  partial: record(0.10, 'fraction', null, 'unverified', 'Trees or buildings shade part of the roof for some hours'),
  heavy: record(0.25, 'fraction', null, 'unverified', 'Shade for several hours a day. A site survey is essential'),
})

// Heat transfer from module to air, W/m²K, with no wind term.
const thermal = (value, note) => record(value, 'W/m2K', 'pvlibThermal', 'high', note)
export const THERMAL = Object.freeze({
  open: thermal(29, 'Frames with air behind, as on flat roofs and ground mounts'),
  roof: thermal(20, 'Parallel to a pitched roof with an air gap'),
})

export const OPTICS = Object.freeze({
  ashraeB0: record(0.05, 'dimensionless', 'pvlibIam', 'high', 'Reflection at low sun angles'),
  albedo: record(0.2, 'dimensionless', null, 'unverified', 'Ordinary ground or roof. PVWatts uses the same value'),
  minTiltDeg: record(10, 'degrees', 'trinaManual', 'high', 'Lowest tilt we choose ourselves. Rain cleans flatter panels less well'),
})

export const FINANCE = Object.freeze({
  years: record(25, 'years', null, 'unverified', 'Study period, close to the usual power warranty'),
  realDiscountRate: record(0.07, 'fraction per year, after inflation', 'irena2025', 'low', 'Our choice, near the middle of the range IRENA reports for large projects: about 3% in the United States to above 10% in high-risk economies. You can change it'),
  realTariffEscalation: record(0, 'fraction per year, above inflation', null, 'unverified', 'Prices are assumed to rise only with inflation'),
  degradation: record(0.005, 'fraction per year', 'jordanKurtz', 'high', 'Median of nearly 2,000 published rates'),
  residualValue: record(0, 'share of price', null, 'unverified', 'Nothing is counted for old equipment at the end'),
  minYearsToReplace: record(3, 'years', null, 'unverified', 'Equipment is not replaced in the last years of the study'),
})

export const BATTERY = Object.freeze({
  roundTripFallback: record(0.92, 'fraction', null, 'unverified', 'Used when the datasheet gives no efficiency'),
  calendarLifeYears: record(12, 'years', null, 'unverified', 'Upper limit on life, whatever the cycles'),
  cycleLifeFallback: record(6000, 'full cycles', null, 'unverified', 'Used when the datasheet gives no cycle life'),
})

export const OFF_GRID = Object.freeze({
  servedTarget: record(0.99, 'share of yearly demand', null, 'unverified', 'Default reliability target'),
})

// How far the real result may be from the expected one.
export const UNCERTAINTY = Object.freeze({
  yield: record(0.10, 'fraction', null, 'unverified', 'Weather data, year to year change and losses together. Our comparisons with other tools differ by about this much'),
  tariff: record(0.20, 'fraction', null, 'unverified', 'Range shown in the sensitivity chart'),
  load: record(0.20, 'fraction', null, 'unverified', 'Range shown in the sensitivity chart'),
})
