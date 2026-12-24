// Electricity bills from bracketed tariffs. See src/data/tariffs.js for the format.

const SUMMER_MONTHS = new Set([5, 6, 7, 8, 9, 10])

function schedulesFor(tariff, month, date) {
  const live = tariff.versions.filter(v => v.validFrom <= date).at(-1) ?? tariff.versions[0]
  return live.summer && SUMMER_MONTHS.has(month) ? live.summer : live.schedules
}

/** Cost of one month's grid import, in the tariff's currency. */
export function monthlyBill(tariff, kwh, { month = 1, date = new Date().toISOString().slice(0, 10) } = {}) {
  const energy = Math.max(0, kwh)
  const schedule = schedulesFor(tariff, month, date).find(s => energy <= s.upTo)
  let cost = 0, from = 0
  for (const [upTo, rate] of schedule.blocks) {
    if (energy <= from) break
    cost += (Math.min(energy, upTo) - from) * rate
    from = upTo
  }
  return (cost + schedule.fixed) * (1 + (tariff.tax ?? 0))
}

/** Yearly cost of twelve monthly imports, January first. */
export function annualBill(tariff, monthlyKwh, options = {}) {
  return monthlyKwh.reduce((sum, kwh, i) => sum + monthlyBill(tariff, kwh, { ...options, month: i + 1 }), 0)
}

/** Monthly consumption that would produce a given bill, by bisection. */
export function kwhFromBill(tariff, amount, options = {}) {
  if (!(amount > 0)) return 0
  let low = 0, high = 100
  while (monthlyBill(tariff, high, options) < amount && high < 1e8) high *= 2
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    if (monthlyBill(tariff, mid, options) < amount) low = mid
    else high = mid
  }
  return high
}
