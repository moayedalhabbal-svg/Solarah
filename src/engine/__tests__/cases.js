// Reference cases A to M from the project brief, as engine inputs.
import { readFileSync } from 'node:fs'
import { applianceById } from '../../data/appliances.js'
import { CITIES } from '../../data/cities.js'
import { unpack } from '../../data/nasaPower.js'

const cache = new Map()
export function cityYear(id) {
  if (!cache.has(id)) cache.set(id, unpack(JSON.parse(readFileSync(new URL(`../../../public/data/cities/${id}.json`, import.meta.url)))))
  return cache.get(id)
}
const at = id => {
  const { lat, lon, tz, country } = CITIES.find(c => c.id === id)
  return { lat, lon, timeZone: tz, country }
}
const uses = list => list.map(([id, hoursPerDay]) => ({ ...applianceById(id), hoursPerDay }))
const homeAppliances = uses([['ac', 8], ['fridge', 24], ['wm', 1], ['tv', 5], ['lights', 8], ['pc', 8]])

export const DATE = '2026-12-24'
export const CASES = {
  A: { city: 'cairo', inputs: { ...at('cairo'), load: { method: 'appliances', items: homeAppliances }, battery: 'yes' } },
  B: { city: 'dubai', inputs: { ...at('dubai'), sector: 'commercial', businessType: 'hotel', load: { method: 'energy', monthlyKwh: 4500 * 365 / 12 } } },
  C: { city: 'alexandria', inputs: { ...at('alexandria'), sector: 'industrial', shiftPattern: 'two', load: { method: 'energy', monthlyKwh: 2400 * 365 / 12 } } },
  D: { city: 'sydney', inputs: { ...at('sydney'), load: { method: 'bill', monthlyBill: 220 }, pricePerKwh: 0.30, battery: 'no' } },
  E: { city: 'berlin', inputs: { ...at('berlin'), load: { method: 'bill', monthlyBill: 140 }, pricePerKwh: 0.35, battery: 'no' } },
  F: { city: 'mumbai', inputs: { ...at('mumbai'), sector: 'commercial', businessType: 'mall', load: { method: 'energy', monthlyKwh: 8000 * 365 / 12 }, pricePerKwh: 14.15, roof: { type: 'flat', widthM: 40, depthM: 25 } } },
  G: { city: 'cairo', inputs: { ...at('cairo'), load: { method: 'bill', monthlyBill: 1500 } } },
  H: { city: 'aswan', inputs: { ...at('aswan'), connection: 'offGrid', load: { method: 'appliances', items: uses([['pump', 6], ['fridge', 24], ['lights', 5]]) } } },
  I: { city: 'berlin', inputs: { ...at('berlin'), load: { method: 'bill', monthlyBill: 90 }, roof: { type: 'pitched', widthM: 4, depthM: 2.5, setbackM: 0.2, tiltDeg: 35, azimuthDeg: 180 }, battery: 'no' } },
  J: { city: 'nairobi', inputs: { ...at('nairobi'), lat: 0, load: { method: 'energy', monthlyKwh: 300 }, pricePerKwh: 28, battery: 'no' } },
  K: { city: 'cairo', inputs: { ...at('cairo'), load: { method: 'bill', monthlyBill: 1500 }, shading: 'heavy' } },
  L: { city: 'cairo', inputs: { ...at('cairo'), load: { method: 'energy', monthlyKwh: 15 } } },
  M13: { city: 'cairo', inputs: { ...at('cairo'), load: { method: 'energy', monthlyKwh: 900 }, panelCount: 13, battery: 'no' } },
  M15: { city: 'cairo', inputs: { ...at('cairo'), load: { method: 'energy', monthlyKwh: 900 }, panelCount: 15, battery: 'yes' } },
}
export const dataFor = name => {
  const { city, inputs } = CASES[name]
  return { resource: { ...cityYear(city), lat: inputs.lat }, date: DATE }
}
