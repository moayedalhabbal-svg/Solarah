// How many real panels fit on a rectangle, and where each one goes.
//
// Pitched roofs: panels lie parallel to the roof.
// Flat roofs and ground: tilted rows. Row pitch keeps the next row out of shadow at
// 10:00 and 14:00 solar time on the winter solstice:
//   pitch = L cos(tilt) + L sin(tilt) / tan(profile angle),
//   tan(profile angle) = tan(sun altitude) / cos(sun azimuth - panel azimuth).
import { sunEvents, sunPosition } from './sun.js'

const RAD = Math.PI / 180
const GAP_M = 0.02
const MIN_PROFILE_DEG = 5
const TWO_HOURS_MS = 7200000

export function shadowProfileDeg(lat, azimuthDeg) {
  const noon = sunEvents(2025, lat >= 0 ? 12 : 6, 21, lat, 0).noonMs
  const angles = [noon - TWO_HOURS_MS, noon + TWO_HOURS_MS].map(ms => {
    const sun = sunPosition(ms, lat, 0)
    const facing = Math.cos((sun.azimuthDeg - azimuthDeg) * RAD)
    // The sun is behind the panels, so the next row in front casts no shadow on this one.
    if (facing <= 0) return 90
    return sun.altitudeDeg <= 0 ? 0 : Math.atan(Math.tan(sun.altitudeDeg * RAD) / facing) / RAD
  })
  return Math.max(MIN_PROFILE_DEG, Math.min(...angles))
}

function grid(roof, module, portrait, tiltDeg, lat, azimuthDeg) {
  const along = portrait ? module.widthM : module.lengthM
  const up = portrait ? module.lengthM : module.widthM
  const usableW = roof.widthM - 2 * roof.setbackM, usableD = roof.depthM - 2 * roof.setbackM
  const flat = roof.type !== 'pitched'
  const footprint = flat ? up * Math.cos(tiltDeg * RAD) : up
  const rowPitchM = flat
    ? footprint + Math.max(GAP_M, up * Math.sin(tiltDeg * RAD) / Math.tan(shadowProfileDeg(lat, azimuthDeg) * RAD))
    : footprint + GAP_M
  const columns = Math.max(0, Math.floor((usableW + GAP_M) / (along + GAP_M) + 1e-9))
  const rows = usableD < footprint ? 0 : Math.floor((usableD - footprint) / rowPitchM + 1e-9) + 1
  return { portrait, columns, rows, capacity: columns * rows, panelWidthM: along, panelDepthM: footprint, rowPitchM, columnPitchM: along + GAP_M }
}

/** Best of portrait and landscape. `roof` is { type, widthM, depthM, setbackM }. */
export function fitRoof(roof, module, { tiltDeg, azimuthDeg, lat }) {
  const options = [true, false].map(portrait => grid(roof, module, portrait, tiltDeg, lat, azimuthDeg))
  return options[1].capacity > options[0].capacity ? options[1] : options[0]
}

/** Position of each panel in metres from the roof's corner, filling the row nearest the sun first. */
export function placePanels(fit, roof, count) {
  return Array.from({ length: Math.min(count, fit.capacity) }, (_, i) => ({
    xM: roof.setbackM + (i % fit.columns) * fit.columnPitchM,
    yM: roof.setbackM + Math.floor(i / fit.columns) * fit.rowPitchM,
  }))
}
