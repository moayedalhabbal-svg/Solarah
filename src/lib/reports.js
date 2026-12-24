// Saved reports. A row keeps the numbers as they were and the answers, so a design can be opened again.
import { acceptAnswers } from './answers.js'

/** One saved row in the units and names the pages use. Old rows stored costs in US dollars. */
export function readReport(row) {
  const current = /^3\./.test(row.assumptions_version ?? '')
  return {
    id: row.id, createdAt: row.created_at, sector: row.sector, city: row.city, country: row.region,
    pvPowerKw: row.system_kw, panelCount: row.panel_count, inverterKw: row.inverter_kw, batteryKwh: row.battery_kwh, dailyKwh: row.daily_kwh,
    cost: row.system_cost, costCurrency: current ? row.currency : 'USD',
    saving: row.annual_savings, savingCurrency: row.currency || 'USD', paybackYears: row.payback_years,
    // Null for reports made before version 3: their answers do not fit today's form.
    answers: acceptAnswers(row.design_inputs),
  }
}

/** The database row for a design. */
export function writeReport(userId, design, answers) {
  const round = (value, digits = 0) => (Number.isFinite(value) ? Math.round(value * 10 ** digits) / 10 ** digits : null)
  const { finance: m } = design
  return {
    user_id: userId, sector: design.site.sector, region: design.site.country.name, city: answers.place.name || null,
    system_kw: round(design.pvPowerKw, 2), panel_count: design.panelCount, inverter_kw: round(design.inverter.acPowerKw, 2),
    battery_kwh: round(design.battery?.usableKwh ?? 0, 2), daily_kwh: round(design.demand.dailyKwh, 1),
    system_cost: round(m.capex), annual_savings: round(m.annualSaving), payback_years: round(m.simplePaybackYears, 1),
    co2_tonnes: round(design.emissions?.tonnesPerYear, 2), currency: m.currency,
    design_inputs: answers, assumptions_version: design.engineVersion,
  }
}
