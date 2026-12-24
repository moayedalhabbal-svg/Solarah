// Year-by-year money, in constant prices (inflation removed) and local currency.
// Year 0 is the purchase. Later flows arrive at the end of each year.

export const npv = (rate, flows) => flows.reduce((sum, flow, year) => sum + flow / (1 + rate) ** year, 0)

/** Discount rate that makes NPV zero, by bisection. Null when no rate between -99% and 1,000% does. */
export function irr(flows) {
  let low = -0.99, high = 10
  if (!(npv(low, flows) > 0) || !(npv(high, flows) < 0)) return null
  for (let i = 0; i < 200; i++) {
    const mid = (low + high) / 2
    if (npv(mid, flows) > 0) low = mid
    else high = mid
  }
  return (low + high) / 2
}

/** Years until the running total reaches zero and stays there, or null. */
export function payback(flows, rate = 0) {
  let total = 0, crossed = null
  flows.forEach((flow, year) => {
    const before = total
    const value = flow / (1 + rate) ** year
    total += value
    if (total >= 0 && before < 0) crossed = year - 1 + -before / value
    else if (total < 0) crossed = null
  })
  return crossed
}

/**
 * savingFirst and savingLast are the bill reductions in the first and last year at today's
 * prices. The years between are a straight line, because output falls steadily.
 * replacements: [{ cost, everyYears }]
 */
export function cashFlow({ capex, savingFirst, savingLast, energyFirstKwh, omPerYear, replacements, years, discountRate, degradation, escalation, minYearsToReplace, residualShare }) {
  const flows = [-capex], costs = [capex], rows = [], energy = [0]
  let running = -capex
  for (let year = 1; year <= years; year++) {
    const progress = years > 1 ? (year - 1) / (years - 1) : 0
    const saving = (savingFirst + (savingLast - savingFirst) * progress) * (1 + escalation) ** (year - 1)
    const replacement = replacements.reduce((sum, r) => {
      const due = Math.floor(year / r.everyYears + 1e-9) > Math.floor((year - 1) / r.everyYears + 1e-9)
      return sum + (due && years - year >= minYearsToReplace ? r.cost : 0)
    }, 0)
    const residual = year === years ? capex * residualShare : 0
    const net = saving - omPerYear - replacement + residual
    running += net
    flows.push(net)
    costs.push(omPerYear + replacement - residual)
    energy.push(energyFirstKwh * (1 - degradation) ** (year - 1))
    rows.push({ year, saving, maintenance: omPerYear, replacement, net, running })
  }
  const energyValue = npv(discountRate, energy)
  return {
    rows, capex,
    simplePaybackYears: payback(flows), discountedPaybackYears: payback(flows, discountRate),
    npv: npv(discountRate, flows), irr: irr(flows),
    lcoePerKwh: energyValue > 0 ? npv(discountRate, costs) / energyValue : null,
  }
}
