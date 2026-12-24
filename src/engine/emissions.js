import { GRID_EMISSIONS } from '../data/emissions.js'

/** Avoided grid emissions in tonnes CO2e a year, or null when the country's grid is unknown. */
export function avoidedEmissions(country, solarKwh) {
  const factor = GRID_EMISSIONS[country]
  return factor ? { tonnesPerYear: solarKwh * factor.value / 1e6, factor } : null
}
