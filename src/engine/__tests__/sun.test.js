import { describe, expect, it } from 'vitest'
import { solarCoordinates, sunEvents, sunPosition } from '../sun.js'

// Noon altitude by geometry: 90 - |latitude - declination|. Solstice declination is 23.44 degrees.
describe('sun position', () => {
  it('has the known declination at solstices and equinoxes', () => {
    expect(solarCoordinates(Date.UTC(2025, 5, 21, 2, 42)).declinationDeg).toBeCloseTo(23.44, 1)
    expect(solarCoordinates(Date.UTC(2025, 11, 21, 15, 3)).declinationDeg).toBeCloseTo(-23.44, 1)
    expect(Math.abs(solarCoordinates(Date.UTC(2025, 2, 20, 9, 1)).declinationDeg)).toBeLessThan(0.02)
  })
  it.each([
    ['Cairo', 30.05, 31.25, 36.51], ['Sydney', -33.87, 151.21, 79.57], ['Berlin', 52.52, 13.4, 14.04], ['Equator', 0, 0, 66.56],
  ])('%s noon altitude on 21 December', (_, lat, lon, expected) => {
    expect(sunEvents(2025, 12, 21, lat, lon).peakAltitudeDeg).toBeCloseTo(expected, 1)
  })
  it('puts the noon sun south in Cairo and north in Sydney', () => {
    expect(sunPosition(sunEvents(2025, 12, 21, 30.05, 31.25).noonMs, 30.05, 31.25).azimuthDeg).toBeCloseTo(180, 0)
    const sydney = sunPosition(sunEvents(2025, 6, 21, -33.87, 151.21).noonMs, -33.87, 151.21).azimuthDeg
    expect(Math.min(sydney, 360 - sydney)).toBeLessThan(0.5)
  })
  it('handles polar day and night in Tromso', () => {
    expect(sunEvents(2025, 6, 21, 69.65, 18.96)).toMatchObject({ state: 'polarDay', dayLengthHours: 24, sunriseMs: null })
    expect(sunEvents(2025, 12, 21, 69.65, 18.96)).toMatchObject({ state: 'polarNight', dayLengthHours: 0, sunsetMs: null })
  })
})
