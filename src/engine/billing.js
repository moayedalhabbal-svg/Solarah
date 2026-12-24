// The yearly electricity bill with solar, including payment or credit for exports.
import { monthlyBill } from './bill.js'

/**
 * Twelve bills from monthly grid import and export in kWh.
 *   netMetering  exports cancel imports in the same month, and any surplus carries forward.
 *                'year' loses the balance after December, 'forever' keeps it.
 *   payment      exports earn a fixed price.
 */
export function yearlyBill({ tariff, exportRule, importKwh, exportKwh, date }) {
  const bill = (kwh, m) => monthlyBill(tariff, kwh, { month: m + 1, date })
  if (exportRule.type !== 'netMetering') {
    const paid = importKwh.reduce((sum, kwh, m) => sum + bill(kwh, m), 0)
    const income = exportRule.type === 'payment' ? exportKwh.reduce((a, b) => a + b, 0) * exportRule.price : 0
    return { paid, exportIncome: income, net: paid - income, unusedCreditKwh: 0 }
  }
  let credit = 0, paid = 0
  // With credits that never expire, the first pass only finds the balance a normal year starts with.
  for (let pass = exportRule.carry === 'forever' ? 0 : 1; pass < 2; pass++) {
    paid = 0
    for (let m = 0; m < 12; m++) {
      const net = importKwh[m] - exportKwh[m] - credit
      credit = Math.max(0, -net)
      paid += bill(Math.max(0, net), m)
    }
  }
  return { paid, exportIncome: 0, net: paid, unusedCreditKwh: credit }
}
