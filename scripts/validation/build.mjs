// Runs the comparisons, saves the numbers the site shows, and rewrites the tables in VALIDATION.md.
// From the repo root: npx vite-node scripts/validation/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { results, tables } from './compare.js'

writeFileSync('src/data/validation.json', `${JSON.stringify(results(), null, 1)}\n`)

let text = readFileSync('VALIDATION.md', 'utf8')
for (const [name, table] of Object.entries(tables())) {
  const block = new RegExp(`(<!-- ${name} -->\\n)[\\s\\S]*?(<!-- end -->)`)
  if (!block.test(text)) throw new Error(`VALIDATION.md has no place for the table "${name}"`)
  text = text.replace(block, (_, start, end) => `${start}${table}\n${end}`)
}
writeFileSync('VALIDATION.md', text)
