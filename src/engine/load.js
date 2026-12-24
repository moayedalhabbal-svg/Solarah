// Hourly electricity demand, from whatever the user knows about their use.
import { COOLING_DAY_MEAN_C } from '../data/appliances.js'
import { BUSINESS_TYPES, businessShape, climateFor, homeShape, SHIFT_PATTERNS, shiftShape } from '../data/loadProfiles.js'
import { annualBill, kwhFromBill } from './bill.js'
import { HOURS, isWeekend, localToUtc, MONTH_OF_DAY, monthOfUtcHour, sumByMonth } from './calendar.js'

const TROPICS_DEG = 15
const mean = list => list.reduce((a, b) => a + b, 0) / list.length

function shapeFor({ sector, businessType, shiftPattern, climate }) {
  if (sector === 'commercial') return businessShape(climate, businessType)
  if (sector === 'industrial') return shiftShape(SHIFT_PATTERNS.find(s => s.id === shiftPattern) ?? SHIFT_PATTERNS[0])
  return homeShape(climate)
}

/** Relative demand for each local hour. Seasons flip in the south and vanish near the equator. */
export function localShape(site) {
  const shape = shapeFor(site)
  const out = new Float64Array(HOURS)
  for (let day = 0; day < 365; day++) {
    const rows = shape[isWeekend(day, site.country) ? 1 : 0]
    const month = (MONTH_OF_DAY[day] + (site.lat < 0 ? 6 : 0)) % 12
    for (let hour = 0; hour < 24; hour++) {
      out[day * 24 + hour] = Math.abs(site.lat) < TROPICS_DEG ? mean(rows.map(r => r[hour])) : rows[month][hour]
    }
  }
  return out
}

const totalsByLocalMonth = local => {
  const out = Array(12).fill(0)
  local.forEach((v, h) => { out[MONTH_OF_DAY[Math.floor(h / 24)]] += v })
  return out
}

function scaleToMonths(shape, monthlyKwh) {
  const totals = totalsByLocalMonth(shape)
  return shape.map((v, h) => {
    const m = MONTH_OF_DAY[Math.floor(h / 24)]
    return v * monthlyKwh[m] / totals[m]
  })
}

const scaleToYear = (shape, annualKwh) => {
  const total = shape.reduce((a, b) => a + b, 0)
  return shape.map(v => v * annualKwh / total)
}

/** Finds the use whose twelve bills average the stated one. The seasonal shape is kept. */
function annualKwhFromMeanBill(shape, tariff, meanBill, date) {
  const totals = totalsByLocalMonth(shape)
  const sum = totals.reduce((a, b) => a + b, 0)
  const meanFor = annual => annualBill(tariff, totals.map(t => t * annual / sum), { date }) / 12
  let low = 0, high = 1000
  while (meanFor(high) < meanBill && high < 1e10) high *= 2
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    if (meanFor(mid) < meanBill) low = mid
    else high = mid
  }
  return high
}

/** Yearly profile of an appliance list. Each runs from its start hour for its hours. */
export function applianceProfile(items, tempC) {
  const out = new Float64Array(HOURS)
  for (let day = 0; day < 365; day++) {
    let sum = 0
    for (let h = 0; h < 24; h++) sum += tempC[day * 24 + h]
    const hotDay = sum / 24 >= COOLING_DAY_MEAN_C
    for (const { watts, quantity = 1, hoursPerDay, startHour, season } of items) {
      if (season === 'hot' && !hotDay) continue
      for (let left = Math.min(24, hoursPerDay), hour = startHour; left > 0; left--, hour++) {
        out[day * 24 + (hour % 24)] += watts * quantity / 1000 * Math.min(1, left)
      }
    }
  }
  return out
}

/**
 * load: { method, ... } where method is one of
 *   bill        monthlyBill, one number or twelve
 *   energy      monthlyKwh, one number or twelve
 *   appliances  items
 *   floorArea   areaM2 (businesses only)
 *   meter       hourlyKwh, 8,760 values in local standard time from 1 January
 */
export function buildLoad(load, { site, resource, tariff, date, offsetHours }) {
  const climate = climateFor(mean(resource.tempC))
  const shape = () => localShape({ ...site, climate })
  const twelve = value => (Array.isArray(value) ? value : null)
  let local
  if (load.method === 'meter') local = Float64Array.from(load.hourlyKwh)
  else if (load.method === 'appliances') local = applianceProfile(load.items, resource.tempC)
  else if (load.method === 'floorArea') {
    const type = BUSINESS_TYPES.find(t => t.id === site.businessType)
    local = scaleToYear(shape(), type.annualKwhPerM2[climate].value * load.areaM2)
  } else if (load.method === 'energy') {
    local = twelve(load.monthlyKwh) ? scaleToMonths(shape(), load.monthlyKwh) : scaleToYear(shape(), load.monthlyKwh * 12)
  } else {
    local = twelve(load.monthlyBill)
      ? scaleToMonths(shape(), load.monthlyBill.map((bill, i) => kwhFromBill(tariff, bill, { month: i + 1, date })))
      : scaleToYear(shape(), annualKwhFromMeanBill(shape(), tariff, load.monthlyBill, date))
  }
  const hourlyKwh = localToUtc(local, offsetHours)
  const annualKwh = hourlyKwh.reduce((a, b) => a + b, 0)
  return {
    method: load.method, hourlyKwh, annualKwh, dailyKwh: annualKwh / 365,
    monthlyKwh: sumByMonth(hourlyKwh, monthOfUtcHour(offsetHours)), peakKw: Math.max(...hourlyKwh),
  }
}
