// What the AI helper may say about a design. It receives finished numbers and must not make new ones.

// Common phrases that say nothing about the design. Each needs its unit: "25 years" passes, "25 panels" does not.
const HARMLESS = /\b(?:24\/7|24 hours|365 days|12 months|25[ -]years?|1 kWh?|1,?000 (?:W|Wh|watts?|watt-hours?))\b|(?:24|٢٤) ساعة|(?:365|٣٦٥) يومًا|(?:12|١٢) شهرًا|(?:25|٢٥) (?:عامًا|سنة)/gi

/** The facts sent to the AI, rounded the way the pages show them. */
export function aiFacts(design) {
  const { finance: m, energy: e, battery, inverter } = design
  const three = v => (Number.isFinite(v) ? Number(v.toPrecision(3)) : null)
  return {
    systemType: design.systemType, currency: m.currency, pvPowerKwp: three(design.pvPowerKw), panels: design.panelCount, panelWatts: design.module.powerW,
    tiltDegrees: Math.round(design.array.tiltDeg), inverterKw: three(inverter.acPowerKw), inverterCount: inverter.units, batteryUsableKwh: three(battery?.usableKwh ?? 0),
    priceInstalled: three(m.capex), priceLow: three(design.range.high.capex), priceHigh: three(design.range.low.capex),
    yearlySaving: three(m.annualSaving), paybackYears: m.simplePaybackYears === null ? null : Math.round(m.simplePaybackYears * 10) / 10,
    netPresentValue: three(m.npv), costPerKwh: three(m.lcoePerKwh), studyYears: m.years, discountRatePercent: Math.round(m.discountRate * 1000) / 10,
    yearlyYieldKwh: three(e.annualYieldKwh), yearlyUseKwh: three(e.annualLoadKwh), importedKwh: three(e.importedKwh), exportedKwh: three(e.exportedKwh),
    shareOfUseCoveredPercent: Math.round((design.offGrid?.servedShare ?? e.selfSufficiency) * 100),
    checksToLookAt: design.checks.filter(c => c.status !== 'pass').map(c => c.id),
  }
}

function readToken(token) {
  return Number(token
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٬,]/g, '').replace('٫', '.'))
}

/** True when every number in the text is one of the facts, allowing for rounding and list numbering. */
export function hasOnlyKnownNumbers(text, facts) {
  // "CO2" is a name, and "1." at the start of a line is a list marker.
  const plain = text.replace(/CO[2₂]e?/gi, '').replace(/^\s*\d{1,2}[.)]\s/gm, '').replace(HARMLESS, '')
  const tokens = plain.match(/[0-9٠-٩۰-۹]+(?:[.,٬٫][0-9٠-٩۰-۹]+)*/g) ?? []
  const allowed = Object.values(facts).filter(Number.isFinite).map(Math.abs)
  return tokens.every(token => {
    const value = readToken(token), decimals = (token.split(/[.٫]/)[1] ?? '').length
    return allowed.some(v => Math.abs(value - v) <= 0.5 * 10 ** -decimals + 1e-9 && (decimals > 0 || Math.round(v) === value))
  })
}
