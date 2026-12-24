import { describe, expect, it } from 'vitest'
import { clockAt, clockTime, sunDay, zoneFromLongitude, zoneLabel } from '../localDay.js'

const CAIRO = { lat: 30.05, lon: 31.25 }

describe('a day of sun by the clock on the wall', () => {
  // SPA gives solar noon in Cairo at 09:56:50 UTC on 21 June 2025. Egypt is UTC+3 in summer, UTC+2 in winter.
  it('adds daylight saving in summer and not in winter', () => {
    expect(clockTime(sunDay('2025-06-21', CAIRO, 'Africa/Cairo').noonMs, 'Africa/Cairo')).toBe('12:57')
    // SPA: 09:53:08 UTC on 21 December.
    expect(clockTime(sunDay('2025-12-21', CAIRO, 'Africa/Cairo').noonMs, 'Africa/Cairo')).toBe('11:53')
  })
  it('takes the peak at solar noon, not at 12:00', () => {
    const day = sunDay('2025-06-21', CAIRO, 'Africa/Cairo')
    // 90 - 30.05 + 23.44
    expect(day.peakAltitudeDeg).toBeCloseTo(83.39, 1)
    expect(Math.max(...day.hours.map(h => h.altitudeDeg))).toBeLessThanOrEqual(day.peakAltitudeDeg)
  })
  it('covers every hour of the local date, including days of 23 and 25 hours', () => {
    // Egypt moves its clocks at midnight on the last Friday of April and the last Thursday of October.
    const spring = sunDay('2026-04-24', CAIRO, 'Africa/Cairo').hours.map(h => h.time)
    expect(spring).toHaveLength(23)
    expect(spring[0]).toBe('01:00')
    expect(sunDay('2026-10-29', CAIRO, 'Africa/Cairo').hours).toHaveLength(25)
    expect(sunDay('2026-07-01', CAIRO, 'Africa/Cairo').hours).toHaveLength(24)
  })
  it('keeps the chosen date where the legal day is not the solar day', () => {
    const day = sunDay('2026-03-10', { lat: -13.83, lon: -171.77 }, 'Pacific/Apia')
    expect(clockAt(day.noonMs, 'Pacific/Apia').date).toBe('2026-03-10')
  })
  it('names fixed zones the way people read them', () => {
    expect([zoneFromLongitude(103.82), zoneFromLongitude(-78.5), zoneFromLongitude(3)].map(zoneLabel)).toEqual(['UTC+7', 'UTC−5', 'UTC'])
    expect(zoneLabel('America/New_York')).toBe('America/New York')
  })
})
