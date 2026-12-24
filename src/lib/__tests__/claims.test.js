import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Claims that were on the site and were not true. This test stops them coming back.
const FALSE_CLAIMS = [
  /solarah\.com/i,
  /powered by claude/i,
  /2,?847/,
  /40\+ countries/i,
  /certified (solar )?(engineer|installer|partner)/i,
  /solarah-verified|verified supplier/i,
  /best ?seller|top pick|hand-picked/i,
  /earns a small/i,
  /commission: ?['"\d]/i,
  /accurate anywhere|real solar irradiance/i,
  /booking confirmed/i,
  /Sara Mansour|Karim Nasser|Lena Vasquez|David Owusu|Priya Kumar|Marco Bianchi/,
  /سولارah/,
  /مهندس(ين|ون)? معتمد/,
]

const root = join(import.meta.dirname, '../../..')
const files = dir => readdirSync(join(root, dir)).flatMap(name => {
  const path = join(dir, name)
  if (statSync(join(root, path)).isDirectory()) return name === '__tests__' ? [] : files(path)
  return /\.(jsx?|ts|json|html|css|sql)$/.test(name) ? [path] : []
})

describe('public copy', () => {
  // Migrations are left out: one names the sample people in order to hide them.
  const checked = ['index.html', 'supabase/schema.sql', ...files('src'), ...files('supabase/functions')]
  it.each(FALSE_CLAIMS.map(claim => [claim]))('does not contain %s', claim => {
    expect(checked.filter(path => claim.test(readFileSync(join(root, path), 'utf8')))).toEqual([])
  })
})
