// The model year is 2025: 8,760 hours, 1 January is a Wednesday.
// Weather is stored by UTC hour. Demand and bills follow local standard time.
// Daylight saving is ignored, so in summer the clock on the wall is one hour ahead.
export const HOURS = 8760

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export const MONTH_OF_DAY = Uint8Array.from(MONTH_DAYS.flatMap((days, m) => Array(days).fill(m)))
const FRIDAY_SATURDAY = new Set(['EG', 'SA', 'JO'])
const wrap = (i, n) => ((i % n) + n) % n

/** 0 is Sunday. */
export const weekdayOfDay = day => (day + 3) % 7
export const isWeekend = (day, country) => {
  const weekday = weekdayOfDay(day)
  return FRIDAY_SATURDAY.has(country) ? weekday === 5 || weekday === 6 : weekday === 0 || weekday === 6
}

/** Standard-time offset of an IANA time zone, in hours. Falls back to longitude. */
export function standardOffsetHours(timeZone, lon) {
  if (!timeZone) return Math.round(lon / 15)
  const at = month => {
    const date = new Date(Date.UTC(2025, month, 15, 12))
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    }).formatToParts(date).map(x => [x.type, Number(x.value)]))
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - date) / 3600000
  }
  return Math.min(at(0), at(6))
}

/** Moves an array of local hours to UTC hours. Half-hour zones average two hours. */
export function localToUtc(local, offsetHours) {
  const whole = Math.floor(offsetHours), part = offsetHours - whole
  return Float64Array.from({ length: HOURS }, (_, h) =>
    (1 - part) * local[wrap(h + whole, HOURS)] + part * local[wrap(h + whole + 1, HOURS)])
}

/** Local month (0 to 11) of each UTC hour. */
export function monthOfUtcHour(offsetHours) {
  const whole = Math.floor(offsetHours)
  return Uint8Array.from({ length: HOURS }, (_, h) => MONTH_OF_DAY[Math.floor(wrap(h + whole, HOURS) / 24)])
}

export function sumByMonth(hourly, months) {
  const out = Array(12).fill(0)
  for (let h = 0; h < HOURS; h++) out[months[h]] += hourly[h]
  return out
}
