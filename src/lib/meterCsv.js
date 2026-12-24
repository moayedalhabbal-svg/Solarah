const HOURS = 8760
const LEAP_EXTRA_FROM = 59 * 24 // 29 February

/**
 * Reads a year of smart-meter data: one row per interval, the last number on each row is kWh.
 * Accepts 60, 30 or 15 minute rows from 1 January. A leap day is removed.
 * Returns { hourly } or { error }.
 */
export function parseMeterCsv(text) {
  const values = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const last = line.split(/[;,\t]/).map(cell => cell.trim().replace(/^"|"$/g, '')).filter(Boolean).at(-1)
    const value = Number(last)
    if (last === undefined || !Number.isFinite(value)) {
      if (values.length === 0) continue // header
      return { error: 'meterBadRow', row: values.length + 1 }
    }
    if (value < 0) return { error: 'meterNegative', row: values.length + 1 }
    values.push(value)
  }
  const perHour = [1, 2, 4].find(n => values.length === HOURS * n || values.length === (HOURS + 24) * n)
  if (!perHour) return { error: 'meterLength', row: values.length }
  if (values.length > HOURS * perHour) values.splice(LEAP_EXTRA_FROM * perHour, 24 * perHour)
  const hourly = Array.from({ length: HOURS }, (_, h) => {
    let sum = 0
    for (let i = 0; i < perHour; i++) sum += values[h * perHour + i]
    return Math.round(sum * 1000) / 1000
  })
  return { hourly }
}
