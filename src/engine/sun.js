// Sun position and daily sun events.
//
// Equations: NOAA Solar Calculator, after Meeus, "Astronomical Algorithms" (2nd ed.),
// chapters 22, 25 and 28. Good to about 0.01° between 1900 and 2100.
// Azimuth is clockwise from true north. All times are UTC milliseconds.
const RAD = Math.PI / 180
const DAY_MS = 86400000
const J2000_MS = Date.UTC(2000, 0, 1, 12)

/** Altitude of the sun's centre at sunrise: refraction (34') plus the sun's radius (16'). */
export const SUNRISE_ALTITUDE_DEG = -0.833

const sin = d => Math.sin(d * RAD)
const cos = d => Math.cos(d * RAD)
const wrap = (value, size) => ((value % size) + size) % size

/** Declination in degrees and equation of time in minutes. */
export function solarCoordinates(ms) {
  const T = (ms - J2000_MS) / DAY_MS / 36525
  const L0 = wrap(280.46646 + T * (36000.76983 + T * 0.0003032), 360)
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
  const centre = sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T))
    + sin(2 * M) * (0.019993 - 0.000101 * T) + sin(3 * M) * 0.000289
  const omega = 125.04 - 1934.136 * T
  const lambda = L0 + centre - 0.00569 - 0.00478 * sin(omega)
  const obliquity = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * cos(omega)
  const declinationDeg = Math.asin(sin(obliquity) * sin(lambda)) / RAD
  const y = Math.tan(obliquity / 2 * RAD) ** 2
  const equationOfTimeMin = 4 / RAD * (y * sin(2 * L0) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L0)
    - 0.5 * y * y * sin(4 * L0) - 1.25 * e * e * sin(2 * M))
  return { declinationDeg, equationOfTimeMin }
}

/** Geometric position, without refraction. */
export function sunPosition(ms, lat, lon) {
  const { declinationDeg, equationOfTimeMin } = solarCoordinates(ms)
  const minutes = wrap(ms, DAY_MS) / 60000
  const hourAngle = (minutes + equationOfTimeMin + 4 * lon) / 4 - 180
  const sinAltitude = sin(lat) * sin(declinationDeg) + cos(lat) * cos(declinationDeg) * cos(hourAngle)
  const altitudeDeg = Math.asin(Math.max(-1, Math.min(1, sinAltitude))) / RAD
  const east = -cos(declinationDeg) * sin(hourAngle)
  const north = sin(declinationDeg) * cos(lat) - cos(declinationDeg) * sin(lat) * cos(hourAngle)
  return { altitudeDeg, azimuthDeg: wrap(Math.atan2(east, north) / RAD, 360) }
}

/**
 * Solar noon, sunrise and sunset for a calendar date at a longitude.
 * `state` is 'normal', 'polarDay' or 'polarNight'. Sunrise and sunset are null at the poles' extremes.
 */
export function sunEvents(year, month, day, lat, lon) {
  const utcNoon = Date.UTC(year, month - 1, day, 12)
  let noonMs = utcNoon - lon * 240000
  for (let i = 0; i < 2; i++) noonMs = utcNoon - lon * 240000 - solarCoordinates(noonMs).equationOfTimeMin * 60000
  const peakAltitudeDeg = sunPosition(noonMs, lat, lon).altitudeDeg

  const crossing = direction => {
    let ms = noonMs
    for (let i = 0; i < 4; i++) {
      const { declinationDeg, equationOfTimeMin } = solarCoordinates(ms)
      const c = (sin(SUNRISE_ALTITUDE_DEG) - sin(lat) * sin(declinationDeg)) / (cos(lat) * cos(declinationDeg))
      if (Math.abs(c) > 1) return null
      ms = utcNoon - lon * 240000 - equationOfTimeMin * 60000 + direction * Math.acos(c) / RAD * 240000
    }
    return ms
  }
  const sunriseMs = crossing(-1)
  const sunsetMs = crossing(1)
  if (sunriseMs === null || sunsetMs === null) {
    return { state: peakAltitudeDeg > SUNRISE_ALTITUDE_DEG ? 'polarDay' : 'polarNight', noonMs, peakAltitudeDeg, sunriseMs: null, sunsetMs: null, dayLengthHours: peakAltitudeDeg > SUNRISE_ALTITUDE_DEG ? 24 : 0 }
  }
  return { state: 'normal', noonMs, peakAltitudeDeg, sunriseMs, sunsetMs, dayLengthHours: (sunsetMs - sunriseMs) / 3600000 }
}
