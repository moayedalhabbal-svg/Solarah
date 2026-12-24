// Turns raw answers into complete engine inputs, or a list of problems to show the user.
import { countryByCode } from '../data/countries.js'
import { MODULES } from '../data/equipment.js'
import { TARIFFS, userTariff } from '../data/tariffs.js'
import { HOURS } from './calendar.js'
import { FINANCE, OFF_GRID, SHADING } from '../data/assumptions.js'
import { BUSINESS_TYPES } from '../data/loadProfiles.js'

const isNumber = v => typeof v === 'number' && Number.isFinite(v)
const DEFAULT_PITCH_DEG = 20
const DEFAULT_LENGTHS = { dcM: 20, acM: 15, batteryM: 2, mainM: 20 }

const positiveSeries = value => (Array.isArray(value)
  ? value.length === 12 && value.every(v => isNumber(v) && v >= 0) && value.some(v => v > 0)
  : isNumber(value) && value > 0)

function loadError(load, sector, tariff) {
  switch (load?.method) {
    case 'bill': return !positiveSeries(load.monthlyBill) ? 'billMissing' : tariff ? null : 'priceNeeded'
    case 'energy': return positiveSeries(load.monthlyKwh) ? null : 'energyMissing'
    case 'meter': return load.hourlyKwh?.length === HOURS && load.hourlyKwh.every(v => isNumber(v) && v >= 0) && load.hourlyKwh.some(v => v > 0) ? null : 'meterInvalid'
    case 'appliances': return load.items?.some(i => i.watts > 0 && (i.quantity ?? 1) > 0 && i.hoursPerDay > 0) ? null : 'appliancesMissing'
    case 'floorArea': return sector !== 'commercial' ? 'floorAreaOnlyForBusinesses' : isNumber(load.areaM2) && load.areaM2 > 0 ? null : 'floorAreaMissing'
    default: return 'loadMissing'
  }
}

export function normalise(raw) {
  const errors = []
  const assumed = []
  const fill = (value, fallback, name) => {
    if (value === null || value === undefined) { assumed.push(name); return fallback }
    return value
  }
  const country = countryByCode(raw.country)
  const sector = raw.sector ?? 'residential'
  if (!isNumber(raw.lat) || !isNumber(raw.lon) || Math.abs(raw.lat) > 90 || Math.abs(raw.lon) > 180) errors.push('locationMissing')

  const offGrid = raw.connection === 'offGrid'
  const price = raw.pricePerKwh ?? null
  let tariff = null
  if (price !== null && !(isNumber(price) && price > 0)) errors.push('priceNotPositive')
  else if (price !== null) tariff = userTariff(price)
  else if (!offGrid || raw.load?.method === 'bill') tariff = TARIFFS[country.code]?.[sector] ?? null
  if (!tariff && !offGrid && !errors.includes('priceNotPositive')) errors.push('priceNeeded')

  const problem = loadError(raw.load, sector, tariff)
  if (problem && !errors.includes(problem) && !(problem === 'priceNeeded' && errors.includes('priceNotPositive'))) errors.push(problem)
  if (sector === 'commercial' && !BUSINESS_TYPES.some(t => t.id === raw.businessType) && raw.load?.method !== 'meter') errors.push('businessTypeMissing')

  const goal = offGrid ? 'offGrid' : raw.goal ?? 'lowestCost'
  if (goal === 'backup' && !(raw.backup?.powerKw > 0 && raw.backup?.hours > 0)) errors.push('backupMissing')
  if (goal === 'backup' && raw.battery === 'no') errors.push('backupNeedsBattery')

  // Without dimensions the roof type still sets the mounting, but nothing limits the size.
  const measured = raw.roof?.widthM != null || raw.roof?.depthM != null
  const roof = measured ? raw.roof : null
  if (roof && !(roof.widthM > 0 && roof.depthM > 0)) errors.push('roofMissing')
  if (raw.shading && !SHADING[raw.shading]) errors.push('shadingUnknown')

  if (errors.length) return { errors }
  const type = raw.roof?.type ?? 'flat'
  const equator = raw.lat >= 0 ? 180 : 0
  return {
    errors,
    inputs: {
      sector, country, lat: raw.lat, lon: raw.lon, timeZone: raw.timeZone ?? null,
      load: raw.load, businessType: raw.businessType ?? null, shiftPattern: raw.shiftPattern ?? 'one',
      tariff, exportPrice: raw.exportPrice ?? null, offGrid, goal,
      battery: offGrid || goal === 'backup' ? 'yes' : raw.battery ?? 'auto',
      backup: goal === 'backup' ? raw.backup : null,
      servedTarget: raw.servedTarget ?? OFF_GRID.servedTarget.value,
      phases: raw.phases ?? (sector === 'residential' ? 1 : 3),
      module: MODULES.find(m => m.id === raw.moduleId) ?? MODULES[0],
      roof: roof && { type, widthM: roof.widthM, depthM: roof.depthM, setbackM: fill(roof.setbackM, 0.5, 'setback') },
      surface: type,
      mounting: type === 'pitched' ? 'roof' : 'open',
      // On a flat roof null means that the engine looks for the best tilt.
      tiltDeg: type === 'pitched' ? fill(raw.tiltDeg, DEFAULT_PITCH_DEG, 'roofPitch') : fill(raw.tiltDeg, null, 'tilt'),
      azimuthDeg: type === 'pitched' ? fill(raw.azimuthDeg, equator, 'roofDirection') : raw.azimuthDeg ?? equator,
      shading: SHADING[raw.shading ?? 'none'].value,
      lengths: Object.fromEntries(Object.entries(DEFAULT_LENGTHS).map(([k, v]) => [k, fill(raw.lengths?.[k], v, `length.${k}`)])),
      discountRate: raw.discountRate ?? FINANCE.realDiscountRate.value,
      escalation: raw.escalation ?? FINANCE.realTariffEscalation.value,
      panelCount: isNumber(raw.panelCount) ? Math.round(raw.panelCount) : null,
      assumed,
    },
  }
}
