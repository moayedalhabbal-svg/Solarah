import { describe, expect, it } from 'vitest'
import { hasOnlyKnownNumbers } from '../aiFacts.js'

const facts = { pvPowerKwp: 4.4, priceInstalled: 192000, netPresentValue: -3130, paybackYears: null, studyYears: 25, name: 'x' }

describe('hasOnlyKnownNumbers', () => {
  it('without a design accepts only the harmless phrases', () => {
    expect(hasOnlyKnownNumbers('Panels often last 25 years.', {})).toBe(true)
    expect(hasOnlyKnownNumbers('A home needs about 5 kWp.', {})).toBe(false)
  })
  it.each([
    'The system is 4.4 kWp.', 'About 4 kWp.', 'It costs EGP 192,000.', 'You lose 3130 over 25 years.', 'النظام ٤٫٤ ك.و',
    '1. First\n2. Second', 'It avoids CO2.', 'No numbers here.', 'There are 24 hours in a day.',
    'Panels are often covered for 25 years.', 'A 25-year warranty is common.', '1 kW is 1,000 watts.', 'تعمل الألواح نحو 25 عامًا.', 'هناك ٢٤ ساعة في اليوم.',
  ])('accepts: %s', text => expect(hasOnlyKnownNumbers(text, facts)).toBe(true))
  it.each(['It is 4.5 kWp.', 'Payback is 7 years.', 'It costs 180,000.', 'You save ٧٠٠٠ a year.', 'About 5 kWp.', 'You need 24 panels.', 'It covers 100% of your use.', 'It costs 1,000 dollars.', 'You save 365 a year.'])('refuses: %s', text => expect(hasOnlyKnownNumbers(text, facts)).toBe(false))
})
