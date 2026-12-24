import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockState } = vi.hoisted(() => ({ mockState: { insertCalls: [], responses: [] } }))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from(table) {
      const builder = {
        insert(payload) { mockState.insertCalls.push({ table, payload }); return builder },
        select: () => builder,
        eq: () => builder,
        then: (resolve, reject) => Promise.resolve(mockState.responses.shift() || { data: null, error: null }).then(resolve, reject),
      }
      return builder
    },
  }),
}))

import { DEFAULT_ANSWERS } from '../answers.js'
import { readReport } from '../reports.js'
import { saveReport } from '../supabase.js'

const answers = { ...DEFAULT_ANSWERS, country: 'EG', bill: '900', place: { name: 'Cairo', nameAr: 'القاهرة', lat: 30.04, lon: 31.24, timeZone: 'Africa/Cairo', country: 'EG' } }
const design = {
  engineVersion: '3.0.0', site: { sector: 'residential', country: { name: 'Egypt' } }, pvPowerKw: 4.4, panelCount: 10,
  inverter: { acPowerKw: 4 }, battery: null, demand: { dailyKwh: 14.26 }, emissions: { tonnesPerYear: 3.456 },
  finance: { currency: 'EGP', capex: 191800.4, annualSaving: 15000.2, simplePaybackYears: null },
}

describe('saveReport', () => {
  beforeEach(() => { mockState.insertCalls.length = 0; mockState.responses.length = 0 })

  it('stores the real currency, keeps "never repaid" as null, and can be opened again', async () => {
    mockState.responses.push({ data: [{ id: 'r1' }], error: null })
    await saveReport('user-1', design, answers)
    const [row] = mockState.insertCalls[0].payload
    expect(row).toMatchObject({ currency: 'EGP', system_cost: 191800, annual_savings: 15000, payback_years: null, battery_kwh: 0, daily_kwh: 14.3, city: 'Cairo', region: 'Egypt' })
    const back = readReport(JSON.parse(JSON.stringify(row)))
    expect(back).toMatchObject({ costCurrency: 'EGP', savingCurrency: 'EGP', paybackYears: null })
    expect(back.answers).toEqual(answers)
  })

  it('saves only the numbers when the database has no design columns', async () => {
    const schemaError = { code: 'PGRST204', message: "Could not find the 'design_inputs' column of 'reports' in the schema cache" }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockState.responses.push({ data: null, error: schemaError }, { data: [{ id: 'r1' }], error: null }, { count: 2 })
    const result = await saveReport('user-1', design, answers)
    expect(mockState.insertCalls).toHaveLength(2)
    expect(mockState.insertCalls[0].payload[0]).toHaveProperty('design_inputs')
    expect(mockState.insertCalls[1].payload[0]).not.toHaveProperty('design_inputs')
    expect(mockState.insertCalls[1].payload[0]).not.toHaveProperty('assumptions_version')
    expect(result.error).toBe(null)
    warn.mockRestore()
  })

  it('does not retry other database errors and returns the failure', async () => {
    const databaseError = { code: '42501', message: 'row-level security violation' }
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockState.responses.push({ data: null, error: databaseError })
    const result = await saveReport('user-1', design, answers)
    expect(mockState.insertCalls).toHaveLength(1)
    expect(result.error).toBe(databaseError)
    error.mockRestore()
  })

  it('reads a report from before version 3 with its cost in dollars and no design to open', () => {
    const old = readReport({ system_cost: 5000, annual_savings: 20000, currency: 'EGP', design_inputs: { region: 'Egypt' }, assumptions_version: '2026.11-v1' })
    expect(old).toMatchObject({ costCurrency: 'USD', savingCurrency: 'EGP', answers: null })
  })
})
