// Downloads the bundled solar data. Run: node scripts/build-cities.mjs [city-id ...]
import { mkdir, writeFile } from 'node:fs/promises'
import { CITIES } from '../src/data/cities.js'
import { fetchTypicalYear, pack } from '../src/data/nasaPower.js'

const OUT = new URL('../public/data/cities/', import.meta.url)
const wanted = process.argv.slice(2)
const queue = CITIES.filter(c => !wanted.length || wanted.includes(c.id))
await mkdir(OUT, { recursive: true })

let failed = 0
async function worker() {
  for (let city = queue.shift(); city; city = queue.shift()) {
    try {
      const file = JSON.stringify({ id: city.id, ...pack(await fetchTypicalYear(city.lat, city.lon)) })
      await writeFile(new URL(`${city.id}.json`, OUT), file)
      console.log(city.id, `${Math.round(file.length / 1024)} kB`)
    } catch (error) {
      failed++
      console.error(city.id, 'FAILED', error.message)
    }
  }
}
await Promise.all([worker(), worker(), worker()])
process.exitCode = failed ? 1 : 0
