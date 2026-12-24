import { describe, it } from 'vitest'
import { PLACES, sweep } from './invariants.js'

describe('invariants, businesses and factories', () => {
  it.each(PLACES.flatMap(id => [['commercial', 500], ['commercial', 20000], ['industrial', 3000], ['industrial', 200000]].map(x => [id, ...x])))('%s, %s, %i kWh a month', sweep)
})
