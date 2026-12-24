import { expect, it } from 'vitest'
import saved from '../src/data/example.json'
import { example } from './example.js'

it('the landing page example is what the engine calculates today', () => {
  // If this fails after a deliberate change, run: npx vite-node scripts/build-example.mjs
  expect(JSON.parse(JSON.stringify(example()))).toEqual(saved)
})
