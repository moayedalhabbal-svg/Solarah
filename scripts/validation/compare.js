// Compares the engine with values from outside this project. Used by build.mjs and by the test.
import { readFileSync } from 'node:fs'
import { MODULES } from '../../src/data/equipment.js'
import { unpack } from '../../src/data/nasaPower.js'
import { optimalTilt, pvOutput } from '../../src/engine/pv.js'
import { sunEvents, sunPosition } from '../../src/engine/sun.js'

const read = path => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url)))
const MODULE = MODULES.find(m => m.id === 'longi-580')
const PVWATTS_INVERTER = 0.96
const SHADING = 0.03
const round = (value, digits = 0) => Number(value.toFixed(digits))

/** Largest differences from the NREL Solar Position Algorithm, one row per place and date. */
export function compareSun() {
  return read('docs/validation/sun-spa.json').rows.map(row => {
    const [year, month, day] = row.date.split('-').map(Number)
    let altitude = 0, azimuth = 0
    for (const [time, spaAltitude, spaAzimuth] of row.hours) {
      const p = sunPosition(Date.parse(time), row.lat, row.lon)
      altitude = Math.max(altitude, Math.abs(p.altitudeDeg - spaAltitude))
      // On the sky, a given azimuth difference shrinks towards the zenith, where azimuth has no meaning.
      const turn = Math.abs((p.azimuthDeg - spaAzimuth + 540) % 360 - 180)
      azimuth = Math.max(azimuth, turn * Math.cos(spaAltitude * Math.PI / 180))
    }
    const ours = sunEvents(year, month, day, row.lat, row.lon)
    const seconds = (ms, stamp) => (ms === null || stamp === null ? null : round(Math.abs(ms - Date.parse(stamp)) / 1000))
    return {
      place: row.place, date: row.date, state: ours.state, spaHasSunrise: row.sunrise !== null,
      altitudeDeg: round(altitude, 4), azimuthDeg: round(azimuth, 4),
      sunriseS: seconds(ours.sunriseMs, row.sunrise), sunsetS: seconds(ours.sunsetMs, row.sunset), noonS: seconds(ours.noonMs, row.transit),
    }
  })
}

/** Yearly yield in kWh per kWp for the ten validation cities. `diff` is ours / theirs - 1. */
export function compareYield() {
  const pvwatts = read('docs/validation/pvwatts-reference.json')
  const atlas = read('docs/validation/global-solar-atlas.json').sites
  return read('docs/validation/pvlib-yield.json').rows.map(ref => {
    const resource = unpack(read(`public/data/cities/${ref.city}.json`))
    const name = ref.city[0].toUpperCase() + ref.city.slice(1)
    const run = (tiltDeg, azimuthDeg) => pvOutput(resource, { tiltDeg, azimuthDeg, mounting: 'open', module: MODULE, shading: SHADING })
    const against = (ours, theirs) => ({ ours: round(ours), theirs: round(theirs), diff: round(ours / theirs - 1, 3) })

    const same = run(ref.tiltDeg, ref.azimuthDeg)
    const p = pvwatts[name]
    const forPvwatts = p?.poaAnnual && run(p.tilt, p.azimuth)
    const g = atlas[name]
    const ghi = resource.ghi.reduce((a, b) => a + b, 0) / 1000
    return {
      city: ref.city,
      sameWeather: { ...against(same.dcKwhPerKw, ref.dcKwhPerKwp), sunlightDiff: round(same.irradiationKwhPerM2 / ref.poaKwhPerM2 - 1, 3) },
      pvwatts: forPvwatts ? {
        ...against(forPvwatts.dcKwhPerKw * PVWATTS_INVERTER, p.acAnnualKwhPerKwp),
        sunlightDiff: round(forPvwatts.irradiationKwhPerM2 / p.poaAnnual - 1, 3),
        ratio: round(forPvwatts.dcKwhPerKw * PVWATTS_INVERTER / forPvwatts.irradiationKwhPerM2, 3), theirRatio: round(p.acAnnualKwhPerKwp / p.poaAnnual, 3),
        stationKm: round(p.station.distance / 1000),
      } : null,
      atlas: { tilt: optimalTilt(resource).tiltDeg, theirTilt: Math.max(0, g.OPTA), horizontal: against(ghi, g.GHI), ...against(run(Math.max(0, g.OPTA), ref.azimuthDeg).dcKwhPerKw * PVWATTS_INVERTER, g.PVOUT_csi) },
    }
  })
}

/** What the site shows: src/data/validation.json. */
export function results() {
  const sun = compareSun()
  const largest = key => Math.max(...sun.map(r => r[key] ?? 0))
  return {
    sun: { cases: sun.length, altitudeDeg: round(largest('altitudeDeg'), 3), azimuthDeg: round(largest('azimuthDeg'), 3), seconds: Math.max(largest('sunriseS'), largest('sunsetS'), largest('noonS')) },
    yield: compareYield(),
  }
}

const signed = fraction => `${fraction > 0 ? '+' : ''}${(fraction * 100).toFixed(1)}%`
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(cells => `| ${cells.join(' | ')} |`).join('\n')
const title = city => city[0].toUpperCase() + city.slice(1)

/** Markdown tables for VALIDATION.md. */
export function tables() {
  const yields = compareYield()
  return {
    sun: table(['Place', 'Date', 'Height, °', 'Direction, °', 'Sunrise, s', 'Solar noon, s', 'Sunset, s'],
      compareSun().map(r => [r.place, r.date, r.altitudeDeg.toFixed(3), r.azimuthDeg.toFixed(3), ...(r.state === 'normal' ? [r.sunriseS, r.noonS, r.sunsetS] : ['none in either', r.noonS, 'none in either'])])),
    'same-weather': table(['City', 'Solarah, kWh/kWp', 'pvlib, kWh/kWp', 'Difference', 'Difference in sunlight on the panels'],
      yields.map(r => [title(r.city), r.sameWeather.ours, r.sameWeather.theirs, signed(r.sameWeather.diff), signed(r.sameWeather.sunlightDiff)])),
    pvwatts: table(['City', 'Solarah, kWh/kWp', 'PVWatts, kWh/kWp', 'Difference', 'Difference in sunlight', 'Performance ratio, ours / theirs', 'Weather station, km away'],
      yields.map(r => (r.pvwatts
        ? [title(r.city), r.pvwatts.ours, r.pvwatts.theirs, signed(r.pvwatts.diff), signed(r.pvwatts.sunlightDiff), `${r.pvwatts.ratio.toFixed(3)} / ${r.pvwatts.theirRatio.toFixed(3)}`, r.pvwatts.stationKm]
        : [title(r.city), '–', 'not obtained', '–', '–', '–', '–']))),
    atlas: table(['City', 'Solarah, kWh/kWp', 'Atlas, kWh/kWp', 'Difference', 'Difference in horizontal sunlight', 'Best tilt, ours / theirs'],
      yields.map(r => [title(r.city), r.atlas.ours, r.atlas.theirs, signed(r.atlas.diff), signed(r.atlas.horizontal.diff), `${r.atlas.tilt}° / ${r.atlas.theirTilt}°`])),
  }
}
