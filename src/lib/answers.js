// The user's answers: one plain object that can be saved, shared and turned into engine inputs.
// Form fields keep text exactly as typed. Numbers are read only here.
import { SHADING } from '../data/assumptions.js'
import { SHIFT_PATTERNS } from '../data/loadTypes.js'
import { applianceById } from '../data/appliances.js'
import { countryByCode } from '../data/countries.js'
import { nearestCity } from '../data/cities.js'
import { TARIFFS } from '../data/tariffs.js'

export const ANSWERS_VERSION = 3
const STORAGE_KEY = 'solarah-answers'
const SAME_TIME_ZONE_KM = 300

export const DEFAULT_ANSWERS = Object.freeze({
  v: ANSWERS_VERSION, mode: 'simple', name: '', sector: 'residential',
  place: null, country: '',
  loadMethod: 'bill', bill: '', monthlyBills: null, kwh: '', monthlyKwh: null, appliances: [], areaM2: '', meter: null,
  businessType: '', shiftPattern: 'one', price: '', exportPrice: '',
  connection: 'grid', goal: 'lowestCost', battery: 'auto', backupKw: '0.5', backupHours: '4',
  phases: '', roofKnown: false, roofType: 'flat', roofWidth: '', roofDepth: '', setback: '', tilt: '', azimuth: '', shading: 'none',
  dcLength: '', acLength: '', moduleId: '', panelCount: '', discountRate: '', escalation: '',
})

/** Reads a typed number, including Arabic digits and separators. Empty or invalid gives null. */
export function readNumber(text) {
  if (typeof text === 'number') return Number.isFinite(text) ? text : null
  const plain = String(text ?? '').trim()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٬,\s]/g, '').replace('٫', '.')
  if (!plain) return null
  const value = Number(plain)
  return Number.isFinite(value) ? value : null
}

const percent = text => { const v = readNumber(text); return v === null ? null : v / 100 }

export const hasTariff = ({ country, sector }) => Boolean(country && TARIFFS[country]?.[sector])
export const currencyOf = ({ country }) => countryByCode(country).currency

/** A place from coordinates. The nearest city supplies the time zone when it is close enough. */
export function placeAt(lat, lon) {
  const { city, km } = nearestCity({ lat, lon })
  return { name: '', nameAr: '', lat, lon, timeZone: km <= SAME_TIME_ZONE_KM ? city.tz : null, country: km <= SAME_TIME_ZONE_KM ? city.country : '' }
}
export const placeFromCity = city => ({ name: city.name, nameAr: city.nameAr, lat: city.lat, lon: city.lon, timeZone: city.tz, country: city.country })

function loadInput(a) {
  const twelve = list => list.map(v => readNumber(v))
  switch (a.loadMethod) {
    case 'energy': return { method: 'energy', monthlyKwh: a.monthlyKwh ? twelve(a.monthlyKwh) : readNumber(a.kwh) }
    case 'appliances': return {
      method: 'appliances',
      items: a.appliances.map(x => ({
        id: x.id, season: applianceById(x.id)?.season ?? 'all', startHour: applianceById(x.id)?.[a.sector === 'residential' ? 'startHour' : 'openHour'] ?? 0,
        watts: readNumber(x.watts) ?? 0, quantity: readNumber(x.quantity) ?? 0, hoursPerDay: readNumber(x.hours) ?? 0,
      })),
    }
    case 'floorArea': return { method: 'floorArea', areaM2: readNumber(a.areaM2) }
    case 'meter': return { method: 'meter', hourlyKwh: a.meter }
    default: return { method: 'bill', monthlyBill: a.monthlyBills ? twelve(a.monthlyBills) : readNumber(a.bill) }
  }
}

/** Answers to engine inputs. The engine checks them and names what is missing. */
export function toEngineInputs(a) {
  const expert = a.mode === 'expert'
  const offGrid = a.connection === 'offGrid'
  const roof = {
    type: a.roofType, setbackM: expert ? readNumber(a.setback) : null,
    // 0 makes the engine ask for a missing dimension instead of ignoring the roof.
    ...(a.roofKnown && { widthM: readNumber(a.roofWidth) ?? 0, depthM: readNumber(a.roofDepth) ?? 0 }),
  }
  return {
    sector: a.sector, country: a.country, lat: a.place?.lat ?? null, lon: a.place?.lon ?? null, timeZone: a.place?.timeZone ?? null,
    load: loadInput(a), businessType: a.businessType || null, shiftPattern: a.shiftPattern,
    pricePerKwh: readNumber(a.price), exportPrice: expert ? readNumber(a.exportPrice) : null,
    connection: a.connection, goal: offGrid ? undefined : a.goal,
    battery: expert && !offGrid && a.goal !== 'backup' ? a.battery : 'auto',
    backup: a.goal === 'backup' && !offGrid ? { powerKw: readNumber(a.backupKw), hours: readNumber(a.backupHours) } : null,
    roof, shading: a.shading,
    // Fields that the form does not show in this mode must not change the result.
    ...((expert || a.roofType === 'pitched') && { tiltDeg: readNumber(a.tilt), azimuthDeg: readNumber(a.azimuth) }),
    ...(expert && {
      phases: a.phases ? Number(a.phases) : null,
      moduleId: a.moduleId || null, panelCount: readNumber(a.panelCount),
      lengths: { dcM: readNumber(a.dcLength), acM: readNumber(a.acLength) },
      discountRate: percent(a.discountRate), escalation: percent(a.escalation),
    }),
  }
}

// ── Saving in this browser ──────────────────────────────────────────────────
export function loadAnswers(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY))
    return saved?.v === ANSWERS_VERSION ? { ...DEFAULT_ANSWERS, ...saved } : DEFAULT_ANSWERS
  } catch {
    return DEFAULT_ANSWERS
  }
}
export function storeAnswers(answers, storage = globalThis.localStorage) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(answers)) } catch { /* private mode or full: the page still works */ }
}

// ── Sharing ─────────────────────────────────────────────────────────────────
// A link carries the answers, not the results, so it always shows a fresh calculation.
// The person's name is left out. Meter data is too long for a link, so it becomes 12 monthly totals.
const MONTH_HOURS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map(d => d * 24)

export function forSharing(answers) {
  const { meter, ...rest } = answers
  delete rest.name
  if (rest.loadMethod === 'meter' && meter) {
    let from = 0
    rest.monthlyKwh = MONTH_HOURS.map(hours => Math.round(meter.slice(from, from += hours).reduce((a, b) => a + b, 0)))
    rest.loadMethod = 'energy'
  }
  return Object.fromEntries(Object.entries(rest).filter(([key, value]) => key === 'v' || JSON.stringify(value) !== JSON.stringify(DEFAULT_ANSWERS[key])))
}

export function encodeAnswers(answers) {
  const bytes = new TextEncoder().encode(JSON.stringify(forSharing(answers)))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function decodeAnswers(text) {
  try {
    const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
    return acceptAnswers(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

const LISTS = new Set(['monthlyBills', 'monthlyKwh', 'meter'])
const CHOICES = {
  mode: ['simple', 'expert'], sector: ['residential', 'commercial', 'industrial'], loadMethod: ['bill', 'energy', 'appliances', 'floorArea', 'meter'],
  shiftPattern: SHIFT_PATTERNS, connection: ['grid', 'offGrid'], goal: ['lowestCost', 'backup', 'maxSolar'], battery: ['auto', 'yes', 'no'],
  roofType: ['flat', 'pitched', 'ground'], shading: Object.keys(SHADING),
}
/** Keeps only known fields of the right kind, because a link or a saved row can hold anything. */
export function acceptAnswers(raw) {
  if (raw?.v !== ANSWERS_VERSION) return null
  const clean = { ...DEFAULT_ANSWERS }
  for (const [key, standard] of Object.entries(DEFAULT_ANSWERS)) {
    const value = raw[key]
    if (value === undefined) continue
    if (CHOICES[key]) {
      if (CHOICES[key].includes(value)) clean[key] = value
    } else if (LISTS.has(key)) {
      if (value === null || (Array.isArray(value) && value.every(v => ['string', 'number'].includes(typeof v)))) clean[key] = value
    } else if (standard === null ? value === null || typeof value === 'object' : typeof value === typeof standard && Array.isArray(value) === Array.isArray(standard)) clean[key] = value
  }
  const { place } = clean
  if (place && !(Number.isFinite(place.lat) && Number.isFinite(place.lon) && typeof place.name === 'string')) clean.place = null
  clean.appliances = clean.appliances.filter(x => x && typeof x.id === 'string')
  return clean
}
