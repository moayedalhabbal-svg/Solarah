// A typical solar year for any point on Earth, from NASA POWER.
// Used by the browser for live lookups and by scripts/build-cities.mjs for the bundled cities.
//
// Typical year: for each calendar month we take, out of 2005 to 2024, the real month whose
// horizontal irradiation is closest to the 20-year mean. Twelve real months are joined into
// 8,760 hours, so the hour-to-hour weather is measured rather than averaged away.
//
// POWER labels each value with the start of its hour in UTC. Checked by comparing
// GHI - DHI with DNI x sin(altitude): the error is smallest 30 minutes after the label.
const API = 'https://power.larc.nasa.gov/api/temporal'
const FIRST_YEAR = 2005
const LAST_YEAR = 2024
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const MISSING = -900
const HOURLY = { ghi: 'ALLSKY_SFC_SW_DWN', dni: 'ALLSKY_SFC_SW_DNI', dhi: 'ALLSKY_SFC_SW_DIFF', tempC: 'T2M', windMs: 'WS10M' }

export const NASA_CREDIT = 'The data was obtained from the National Aeronautics and Space Administration (NASA) Langley Research Center\'s Prediction Of Worldwide Energy Resources (POWER) project funded through the NASA Earth Science Division.'

const pad = n => String(n).padStart(2, '0')

async function query(path, params, options) {
  const search = new URLSearchParams({ community: 'RE', format: 'JSON', ...params })
  const response = await fetch(`${API}/${path}/point?${search}`, options)
  if (!response.ok) throw new Error(`NASA POWER answered ${response.status}`)
  return response.json()
}

/** Month by month, the year whose value is closest to the long-term mean. */
export function pickTypicalYears(monthly) {
  return DAYS.map((_, i) => {
    const rows = []
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
      const value = monthly[`${year}${pad(i + 1)}`]
      if (value > MISSING) rows.push({ year, value })
    }
    if (!rows.length) throw new Error('No long-term solar data for this place')
    const mean = rows.reduce((s, r) => s + r.value, 0) / rows.length
    return { mean, year: rows.reduce((a, b) => (Math.abs(b.value - mean) < Math.abs(a.value - mean) ? b : a)).year }
  })
}

/** Replace short gaps with the last good value, and refuse data with more than 1% missing. */
function fillGaps(values) {
  let missing = 0, last = Math.max(0, values.find(v => v > MISSING) ?? 0)
  const out = values.map(v => {
    if (v > MISSING) { last = v; return v }
    missing++
    return last
  })
  if (missing > values.length * 0.01) throw new Error('Too much missing solar data for this place')
  return out
}

export async function fetchTypicalYear(lat, lon, { signal } = {}) {
  const place = { latitude: lat, longitude: lon }
  const monthly = await query('monthly', {
    ...place, parameters: 'ALLSKY_SFC_SW_DWN,T2M_MIN,T2M_MAX', start: FIRST_YEAR, end: LAST_YEAR,
  }, { signal })
  const long = monthly.properties.parameter
  const typical = pickTypicalYears(long.ALLSKY_SFC_SW_DWN)
  const good = values => Object.values(values).filter(v => v > MISSING)

  const months = await Promise.all(typical.map(({ year }, i) => query('hourly', {
    ...place, parameters: Object.values(HOURLY).join(','), 'time-standard': 'UTC',
    start: `${year}${pad(i + 1)}01`, end: `${year}${pad(i + 1)}${DAYS[i]}`,
  }, { signal })))

  const series = {}
  for (const [name, parameter] of Object.entries(HOURLY)) {
    series[name] = fillGaps(months.flatMap(m => Object.values(m.properties.parameter[parameter])))
    if (series[name].length !== 8760) throw new Error('NASA POWER returned an incomplete year')
  }
  return {
    lat, lon,
    elevationM: Math.round(monthly.geometry.coordinates[2]),
    years: typical.map(t => t.year),
    // Long-term mean horizontal irradiation, kWh/m² per day, for each month.
    monthlyGhiPerDay: typical.map(t => Math.round(t.mean * 100) / 100),
    recordMinC: Math.min(...good(long.T2M_MIN)),
    recordMaxC: Math.max(...good(long.T2M_MAX)),
    ...series,
  }
}

/** Compact form for bundled files: whole W/m², tenths of a degree and of a m/s. */
export function pack(year) {
  const tenths = values => values.map(v => Math.round(v * 10))
  return { ...year, ghi: year.ghi.map(Math.round), dni: year.dni.map(Math.round), dhi: year.dhi.map(Math.round), tempC: tenths(year.tempC), windMs: tenths(year.windMs) }
}

export function unpack(file) {
  return { ...file, tempC: file.tempC.map(v => v / 10), windMs: file.windMs.map(v => v / 10) }
}
