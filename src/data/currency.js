import { record } from './sources.js'

// Units of local currency per 1 USD, on RATES_DATE. Costs stay in their source currency
// and are converted once, by convert().
export const RATES_DATE = '2026-12-24'

const perUsd = {
  USD: 1, EGP: 53.897, SAR: 3.75, AED: 3.6725, JOD: 0.709, MAD: 10.311, EUR: 0.9365, GBP: 0.7842,
  CAD: 1.437, AUD: 1.5388, INR: 92.913, PKR: 276.59, NGN: 1398.9, KES: 130.18, ZAR: 17.793,
}

export const RATES = Object.freeze(Object.fromEntries(
  Object.entries(perUsd).map(([code, value]) => [code, record(value, `${code} per USD`, 'exchangeRate', 'high')]),
))

export function convert(amount, from, to, rates = RATES) {
  if (from === to) return amount
  const a = rates[from]?.value, b = rates[to]?.value
  if (!a || !b) throw new Error(`No exchange rate for ${from} to ${to}`)
  return amount / a * b
}
