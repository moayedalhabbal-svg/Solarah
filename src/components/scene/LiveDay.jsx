import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pause, Play } from 'lucide-react'
import { useFormat } from '../../lib/format.js'
import SystemScene from './SystemScene.jsx'
import styles from './scene.module.css'

const STEP = 0.25
const FEW_KW = 0.01

/** Value at a time of day, between the averages of the hours around it. */
function valueAt(hours, time) {
  const middle = time - 0.5, from = Math.floor(middle), share = middle - from
  const at = h => hours[((h % 24) + 24) % 24]
  return at(from) * (1 - share) + at(from + 1) * share
}

/** Sunrise and sunset, read from the hours in which the panels deliver something. */
export function daylight(solar) {
  const first = solar.findIndex(v => v > 0), last = solar.findLastIndex(v => v > 0)
  return first < 0 ? [6, 18] : [first, last + 1]
}

/** One calculated day to play with: move the sun and see where the power comes from. */
export default function LiveDay({ day, building, roof, battery, grid, note, start = 11 }) {
  const { t } = useTranslation()
  const f = useFormat()
  const [time, setTime] = useState(start)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setTime(now => (now + STEP) % 24), 120)
    return () => clearInterval(timer)
  }, [playing])

  const solar = day.solarToLoad.map((v, h) => v + day.exported[h])
  const [sunrise, sunset] = daylight(solar)
  const kw = { sun: valueAt(solar, time), use: valueAt(day.load, time), battery: valueAt(day.batteryToLoad, time), imported: valueAt(day.imported, time), exported: valueAt(day.exported, time) }
  const some = key => kw[key] > FEW_KW
  const clock = `${String(Math.floor(time)).padStart(2, '0')}:${String(Math.round(time % 1 * 60)).padStart(2, '0')}`
  const power = value => f.kw(value, value < 10 ? 2 : 0)
  const readings = [['sun', '#FFC043'], ['use', '#FFFFFF'], battery && ['battery', '#5FD08F'], grid && ['imported', '#C4B8FF'], grid && ['exported', '#C4B8FF']].filter(Boolean)
  return (
    <div className={styles.live}>
      <SystemScene building={building} roof={roof} battery={battery} grid={grid} hour={time} sunrise={sunrise} sunset={sunset}
        flow={{ solar: some('sun'), home: some('use'), battery: some('battery'), imported: some('imported') && kw.imported >= kw.exported, exported: some('exported') && kw.exported > kw.imported }} />
      <div className={styles.controls}>
        <button type="button" className={styles.play} aria-label={t(playing ? 'scene.pause' : 'scene.play')} onClick={() => setPlaying(p => !p)}>
          {playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
        </button>
        <input type="range" className={styles.range} min="0" max={24 - STEP} step={STEP} value={time} dir="ltr" aria-label={t('scene.time')} aria-valuetext={clock}
          onChange={e => { setPlaying(false); setTime(Number(e.target.value)) }} />
        <span className={styles.time}>{clock}</span>
      </div>
      <dl className={styles.readings}>
        {readings.map(([id, colour]) => <div key={id}><dt><span className={styles.dot} style={{ background: colour }} /> {t(`scene.kw.${id}`)}</dt><dd>{power(kw[id])}</dd></div>)}
      </dl>
      {note && <p className={styles.hint}>{note}</p>}
    </div>
  )
}
