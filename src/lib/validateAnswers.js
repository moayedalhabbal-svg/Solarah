// Problems on one step of the form, as { field: [errorKey, values] }.
import { hasTariff, readNumber } from './answers.js'

export const RANGES = {
  bill: [0, 1e9], kwh: [0, 1e9], price: [0, 1e5], exportPrice: [0, 1e5], areaM2: [1, 1e6],
  roofWidth: [1, 1000], roofDepth: [1, 1000], setback: [0, 10], tilt: [0, 90], dcLength: [1, 500], acLength: [1, 500],
  backupKw: [0.1, 1000], backupHours: [0.5, 72], panelCount: [2, 20000], discountRate: [0, 30], escalation: [-10, 20],
}
export const STEPS = ['place', 'use', 'roof', 'goal']

const badNumber = (key, text) => {
  if (String(text ?? '').trim() === '') return null
  const value = readNumber(text), [min, max] = RANGES[key]
  return value === null || value < min || value > max ? ['numberInvalid', { min, max }] : null
}

const positive = text => (readNumber(text) ?? 0) > 0
const twelveOk = list => list.some(positive) && list.every(v => (readNumber(v) ?? -1) >= 0)

function place(a) {
  return {
    place: a.place ? null : ['locationMissing'],
    country: a.country ? null : ['countryMissing'],
  }
}

function use(a) {
  const offGrid = a.connection === 'offGrid'
  const load = {
    bill: () => ({ bill: (a.monthlyBills ? twelveOk(a.monthlyBills) : positive(a.bill)) ? badNumber('bill', a.bill) : ['billMissing'] }),
    energy: () => ({ kwh: (a.monthlyKwh ? twelveOk(a.monthlyKwh) : positive(a.kwh)) ? badNumber('kwh', a.kwh) : ['energyMissing'] }),
    appliances: () => ({ appliances: a.appliances.some(x => positive(x.watts) && positive(x.quantity) && positive(x.hours)) ? null : ['appliancesMissing'] }),
    floorArea: () => ({ areaM2: positive(a.areaM2) ? badNumber('areaM2', a.areaM2) : ['floorAreaMissing'] }),
    meter: () => ({ meter: a.meter ? null : ['meterInvalid'] }),
  }[a.loadMethod]()
  const typed = String(a.price).trim() !== ''
  const needed = !hasTariff(a) && (!offGrid || a.loadMethod === 'bill')
  return {
    ...load,
    businessType: a.sector === 'commercial' && a.loadMethod !== 'meter' && !a.businessType ? ['businessTypeMissing'] : null,
    price: typed ? (positive(a.price) ? badNumber('price', a.price) : ['priceNotPositive']) : needed ? ['priceNeeded'] : null,
  }
}

function roof(a) {
  const size = key => (a.roofKnown ? (positive(a[key]) ? badNumber(key, a[key]) : ['roofMissing']) : null)
  return {
    roofWidth: size('roofWidth'), roofDepth: size('roofDepth'), tilt: badNumber('tilt', a.tilt),
    ...(a.mode === 'expert' && { setback: badNumber('setback', a.setback), dcLength: badNumber('dcLength', a.dcLength), acLength: badNumber('acLength', a.acLength) }),
  }
}

function goal(a) {
  const backup = a.goal === 'backup' && a.connection !== 'offGrid'
  return {
    backupKw: backup ? (positive(a.backupKw) ? badNumber('backupKw', a.backupKw) : ['backupMissing']) : null,
    backupHours: backup ? (positive(a.backupHours) ? badNumber('backupHours', a.backupHours) : ['backupMissing']) : null,
    ...(a.mode === 'expert' && Object.fromEntries(['panelCount', 'exportPrice', 'discountRate', 'escalation'].map(k => [k, badNumber(k, a[k])]))),
  }
}

const CHECKS = { place, use, roof, goal }

export function stepProblems(step, answers) {
  return Object.fromEntries(Object.entries(CHECKS[step](answers)).filter(([, problem]) => problem))
}

/** The first step with a problem, or null when the form is complete. */
export const firstBadStep = answers => STEPS.find(step => Object.keys(stepProblems(step, answers)).length > 0) ?? null
