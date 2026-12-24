import { record } from './sources.js'

// Average grid carbon intensity, life-cycle basis. The average, not the marginal plant, so
// avoided emissions are an estimate.
const g = (value, year) => record(value, 'gCO2e/kWh', 'emberOwid', 'high', `Data year ${year}`)

export const GRID_EMISSIONS = Object.freeze({
  EG: g(563.23, 2025), SA: g(691.95, 2024), AE: g(467.51, 2024), JO: g(529.79, 2024), MA: g(596.4, 2025),
  DE: g(329.65, 2025), GB: g(217.41, 2025), ES: g(153.6, 2025), IT: g(284.78, 2025), FR: g(41.44, 2025),
  NL: g(253.56, 2025), US: g(384.4, 2025), CA: g(190.72, 2025), AU: g(525.18, 2025), IN: g(670.13, 2025),
  PK: g(346.56, 2025), NG: g(455.71, 2025), KE: g(95.44, 2025), ZA: g(699.29, 2025),
})
