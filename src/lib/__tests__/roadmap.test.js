import { describe, expect, it } from 'vitest'
import { SOURCES } from '../../data/sources.js'
import { CASES, dataFor } from '../../engine/__tests__/cases.js'
import { computeDesign } from '../../engine/design.js'
import en from '../../locales/en.json'
import { makeFormat } from '../format.js'
import { ISOLATION_STEPS, roadmap } from '../roadmap.js'

const f = makeFormat('en', (key, values) => `${key} ${JSON.stringify(values ?? {})}`)
const steps = (name, extra = {}) => roadmap(computeDesign({ ...CASES[name].inputs, ...extra }, dataFor(name)), f)
const ids = list => list.flatMap(s => s.points.map(p => p.id))

describe('from design to working system', () => {
  it.each(Object.keys(CASES))('case %s: every point has words, and its source exists', name => {
    for (const p of steps(name).flatMap(s => s.points)) {
      expect(en.next.points[p.id]).toBeTruthy()
      if (p.source) expect(SOURCES[p.source]).toBeTruthy()
    }
  })
  it('follows the Egyptian size classes', () => {
    expect(ids(steps('G'))).toEqual(expect.arrayContaining(['egFileSmall', 'egFeeSmall', 'egMonitor']))
    expect(ids(steps('C'))).toEqual(expect.arrayContaining(['egFileMedium', 'egMaintain']))
  })
  it('asks nothing of the grid when there is none', () => {
    const farm = steps('H')
    expect(farm.map(s => s.id)).not.toContain('connection')
    expect(ids(farm)).toContain('noGrid')
    expect(ids(farm).some(id => id.startsWith('eg'))).toBe(false)
  })
  it('says so when the rules of a country were not checked', () => {
    expect(ids(steps('D'))).toContain('unknown')
  })
  it('proves the circuit dead last, after measuring that no current flows and unplugging', () => {
    const at = id => ISOLATION_STEPS.indexOf(id)
    expect(at('breaker')).toBeLessThan(at('switch'))
    expect(at('clamp')).toBeLessThan(at('unplug'))
    expect(at('unplug')).toBeLessThan(at('prove'))
  })
})
