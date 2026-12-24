// Closer to zero than this share of the price, "better off" or "worse off" would claim too much.
const EVEN = 0.01

/** The recommendation in plain sentences. The first says what, the rest say whether it pays. */
export function verdictLines(design, t, f) {
  const { finance: m, verdict, offGrid, inverter, array, battery, pvPowerKw, panelCount, systemType } = design
  // "We suggest" would be wrong for a design that loses money.
  const lines = [t(`result.${verdict.pays === false ? 'best' : 'sentence'}.${systemType}`, { panels: f.panels(panelCount), kwp: f.kwp(pvPowerKw), inverter: f.kw(inverter.acPowerKw), battery: f.kwh(battery?.usableKwh) })]
  const values = { payback: f.years(m.simplePaybackYears), npv: f.money(Math.abs(m.npv), m.currency), years: m.years, rate: f.percent(m.discountRate, 1), irr: f.percent(m.irr, 1) }
  if (offGrid) lines.push(t('result.verdict.offGrid', { share: f.percent(offGrid.servedShare, 1), lcoe: f.price(m.lcoePerKwh, m.currency) }))
  if (verdict.generatorAdvised) lines.push(t('result.verdict.generator', { target: f.percent(offGrid.target) }))
  const even = verdict.pays !== null && m.irr !== null && Math.abs(m.npv) < EVEN * m.capex
  if (even) lines.push(t('result.verdict.even', values))
  else if (verdict.pays === true) lines.push(t('result.verdict.pays', values))
  else if (verdict.pays === false) {
    lines.push(t(`result.verdict.${m.simplePaybackYears === null ? 'never' : 'slow'}`, values))
    if (verdict.breakEvenPriceFactor) lines.push(t('result.verdict.change', { change: f.percent(verdict.breakEvenPriceFactor - 1) }))
    if (verdict.breakEvenCapex) lines.push(t('result.verdict.changeCost', { capex: f.money(verdict.breakEvenCapex, m.currency) }))
  }
  if (design.batteryLeftOut) lines.push(t('result.verdict.batteryLeftOut'))
  if (array.requestedPanels && array.requestedPanels !== panelCount) lines.push(t('result.verdict.fewerPanels', { asked: f.panels(array.requestedPanels), used: f.panels(panelCount) }))
  return lines
}
