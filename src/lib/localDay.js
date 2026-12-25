// One day of sun as read from the clock on the wall, including daylight saving.
import { sunEvents, sunPosition } from '../engine/sun.js'

const HOUR = 3600000
const DAY = 24 * HOUR
const formatters = new Map()

/** Calendar date and clock time of an instant in an IANA time zone. */
export function clockAt(ms, timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(timeZone, new Intl.DateTimeFormat('en-CA', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }))
  }
  const p = Object.fromEntries(formatters.get(timeZone).formatToParts(ms).map(x => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** Clock time rounded to the nearest minute. */
export const clockTime = (ms, timeZone) => clockAt(ms + 30000, timeZone).time

/** Fixed-offset zone from longitude, for places whose legal time is not known. */
export const zoneFromLongitude = lon => {
  const hours = Math.round(lon / 15)
  return hours === 0 ? 'Etc/GMT' : `Etc/GMT${hours > 0 ? '-' : '+'}${Math.abs(hours)}`
}

/** Readable name. "Etc/GMT-7" means seven hours AHEAD of UTC, so it is never shown as it is written. */
export const zoneLabel = zone => {
  const fixed = /^Etc\/GMT([+-]\d+)?$/.exec(zone)
  if (!fixed) return zone.replaceAll('_', ' ')
  return fixed[1] ? `UTC${fixed[1][0] === '-' ? '+' : '−'}${fixed[1].slice(1)}` : 'UTC'
}

/** First instant of a calendar date. Some clocks skip midnight (Egypt in April), so it is searched for. */
function startOfDay(date, timeZone) {
  let ms = Date.parse(`${date}T00:00:00Z`) - 15 * HOUR
  while (clockAt(ms, timeZone).date !== date) ms += HOUR / 4
  return ms
}

/** Sun events, hourly heights and the track across the sky for one calendar date. */
export function sunDay(date, { lat, lon }, timeZone) {
  // Where the legal date is not the solar date (Samoa), use the noon that falls on the chosen date.
  const events = [0, -1, 1].map(shift => {
    const d = new Date(Date.parse(date) + shift * DAY)
    return sunEvents(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), lat, lon)
  })
  const event = events.find(e => clockAt(e.noonMs, timeZone).date === date) ?? events[0]

  const hours = []
  for (let ms = startOfDay(date, timeZone); ; ms += HOUR / 4) {
    const clock = clockAt(ms, timeZone)
    if (clock.date !== date) break
    if (clock.time.endsWith(':00')) hours.push({ ms, time: clock.time, ...sunPosition(ms, lat, lon) })
  }
  const track = []
  for (let ms = event.noonMs - DAY / 2; ms <= event.noonMs + DAY / 2; ms += HOUR / 12) {
    const p = sunPosition(ms, lat, lon)
    if (p.altitudeDeg >= 0) track.push({ ms, ...p })
  }
  return { ...event, noonAzimuthDeg: sunPosition(event.noonMs, lat, lon).azimuthDeg, hours, track }
}
