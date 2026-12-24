// Saves the landing page example. Run after any change to the engine or its data:
// npx vite-node scripts/build-example.mjs
import { writeFileSync } from 'node:fs'
import { example } from './example.js'

writeFileSync('src/data/example.json', `${JSON.stringify(example(), null, 1)}\n`)
