import { describe, it } from 'vitest'
import { PLACES, sweep } from './invariants.js'

describe('invariants, homes', () => {
  it.each(PLACES.flatMap(id => [40, 400, 2500].map(kwh => [id, 'residential', kwh])))('%s, %s, %i kWh a month', sweep)
})
