import { nearestCity } from './cities.js'
import { fetchTypicalYear, unpack } from './nasaPower.js'

// POWER's own grid is about 50 km wide, so a city this close shares the same data.
const SAME_PLACE_KM = 25
const LIVE_TIMEOUT_MS = 20000

const cache = new Map()

async function loadCity(city) {
  const response = await fetch(`${import.meta.env.BASE_URL}data/cities/${city.id}.json`)
  if (!response.ok) throw new Error(`Solar data for ${city.name} could not be loaded`)
  return unpack(await response.json())
}

/**
 * Solar year for a point, with a description of where it came from:
 *   bundled   the point is at a bundled city
 *   live      fetched from NASA POWER for these coordinates
 *   fallback  NASA was unreachable, so the nearest bundled city is used, `km` away
 */
async function load(point) {
  const { city, km } = nearestCity(point)
  if (km <= SAME_PLACE_KM) return { ...await loadCity(city), origin: 'bundled', city, km }
  try {
    const year = await fetchTypicalYear(point.lat, point.lon, { signal: AbortSignal.timeout(LIVE_TIMEOUT_MS) })
    return { ...year, origin: 'live', city, km: 0 }
  } catch {
    return { ...await loadCity(city), origin: 'fallback', city, km }
  }
}

export async function loadResource({ lat, lon }) {
  const point = { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 }
  const key = `${point.lat},${point.lon}`
  if (cache.has(key)) return cache.get(key)
  const resource = await load(point)
  // A fallback is not cached, so the next attempt tries the live service again.
  if (resource.origin !== 'fallback') cache.set(key, resource)
  return resource
}
