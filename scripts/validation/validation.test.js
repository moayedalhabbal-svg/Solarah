// Expected values come from NREL SPA, pvlib, PVWatts and the Global Solar Atlas, saved in docs/validation.
import { describe, expect, it } from 'vitest'
import saved from '../../src/data/validation.json'
import { compareSun, results } from './compare.js'

describe('against outside references', () => {
  it.each(compareSun().map(r => [r.place, r.date, r]))('sun in %s on %s: 0.1° and one minute', (_, __, r) => {
    expect(r.altitudeDeg).toBeLessThan(0.1)
    expect(r.azimuthDeg).toBeLessThan(0.1)
    expect(r.noonS).toBeLessThan(60)
    if (r.spaHasSunrise) {
      expect(r.sunriseS).toBeLessThan(60)
      expect(r.sunsetS).toBeLessThan(60)
    } else expect(r.state).toBe(r.date.endsWith('06-21') ? 'polarDay' : 'polarNight')
  })
  it.each(results().yield.map(r => [r.city, r]))('yield in %s: within 5%% of pvlib on the same weather', (_, r) => {
    expect(Math.abs(r.sameWeather.diff)).toBeLessThan(0.05)
    // Whatever the weather source, losses per unit of sunlight must agree with PVWatts.
    if (r.pvwatts) expect(Math.abs(r.pvwatts.ratio / r.pvwatts.theirRatio - 1)).toBeLessThan(0.05)
  })
  it('publishes the numbers the engine gives today', () => {
    // If this fails after a deliberate change, run: npx vite-node scripts/validation/build.mjs
    expect(results()).toEqual(saved)
  })
})
