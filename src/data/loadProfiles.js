import shapes from './loadShapes.json'
import { record } from './sources.js'

// Hourly electricity shapes, local standard time.
//
// Homes and businesses: modelled building stock published by NREL, state totals for
// Arizona (hot, dry) and New York (cool). The source files use US Eastern time, which we
// confirmed from their rooftop solar output, so Arizona was moved back two hours.
// shapes[state][type][0 weekday | 1 weekend][month][hour], where 1 is the yearly mean.
//
// These are American buildings. They set the timing of use, not the amount, which comes from
// the user's bill. Homes in Arizona have more electric cooling and heating than most homes
// elsewhere. Hourly meter data is always better.
const HOT_CLIMATE_MEAN_C = 18

export const climateFor = meanTempC => (meanTempC >= HOT_CLIMATE_MEAN_C ? 'az' : 'ny')

const type = (id, name, shape, perM2) => Object.freeze({
  id, name, shape,
  // Typical yearly use per m² of floor, from the same source, for people without a bill.
  annualKwhPerM2: Object.freeze({
    az: record(perM2[0], 'kWh/m2/year', 'nrelEulp', 'medium', 'United States building stock, Arizona'),
    ny: record(perM2[1], 'kWh/m2/year', 'nrelEulp', 'medium', 'United States building stock, New York'),
  }),
})

export const BUSINESS_TYPES = Object.freeze([
  type('office_sm', 'Office building (small, under 500 m²)', 'officeSmall', [132.5, 98.2]),
  type('office_lg', 'Office building (large, over 500 m²)', 'officeLarge', [149.3, 115.8]),
  type('retail', 'Retail shop', 'retail', [160.2, 133.0]),
  type('mall', 'Shopping mall', 'retail', [160.2, 133.0]),
  type('hotel', 'Hotel', 'hotel', [360.2, 233.3]),
  type('restaurant', 'Restaurant or cafe', 'restaurant', [584.9, 500.8]),
  type('hospital', 'Hospital or clinic', 'hospital', [218.9, 211.7]),
  type('school', 'School', 'school', [125.6, 84.4]),
  type('warehouse', 'Warehouse', 'warehouse', [60.9, 57.4]),
])

// Factories differ too much for a typical figure, so the user must give a bill or meter data.
// The shape is a plain shift pattern: full use while working, a base load otherwise.
export const SHIFT_PATTERNS = Object.freeze([
  { id: 'one', name: 'One shift, 08:00 to 16:00', start: 8, end: 16, weekend: false },
  { id: 'two', name: 'Two shifts, 06:00 to 22:00', start: 6, end: 22, weekend: false },
  { id: 'three', name: 'Round the clock, every day', start: 0, end: 24, weekend: true },
])

export const IDLE_LOAD_SHARE = record(0.2, 'share of working load', null, 'unverified', 'Factory load outside working hours.')

export function shiftShape({ start, end, weekend }) {
  const day = working => Array.from({ length: 24 }, (_, h) => (working && h >= start && h < end ? 1 : IDLE_LOAD_SHARE.value))
  const year = working => Array(12).fill(day(working))
  return [year(true), year(weekend)]
}

export const homeShape = climate => shapes[climate].home
export const businessShape = (climate, id) => shapes[climate][BUSINESS_TYPES.find(t => t.id === id)?.shape ?? 'officeSmall']
