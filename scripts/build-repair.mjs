// Puts supabase/REPAIR_LIVE.sql together, so the repair and the migrations cannot drift apart.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../supabase/${path}`, import.meta.url), 'utf8')
const migrations = readdirSync(new URL('../supabase/migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()

export const repairText = () => [
  read('repair/1_before.sql'),
  ...migrations.map(name => `-- ──────── ${name} ────────\n${read(`migrations/${name}`)}`),
  read('repair/2_after.sql'),
].join('\n')

if (process.argv[1]?.endsWith('build-repair.mjs')) writeFileSync(new URL('../supabase/REPAIR_LIVE.sql', import.meta.url), repairText())
