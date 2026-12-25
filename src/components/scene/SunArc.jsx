import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../lib/format.js'
import { directionKey } from '../../lib/direction.js'
import styles from './scene.module.css'

const W = 880, H = 400, HORIZON = 320, TOP = 34
const angle = (a, centre) => ((a - centre + 540) % 360) - 180

/** The sky as you would see it standing on the roof and facing the midday sun. Drag to move the sun along its real track. */
export default function SunArc({ day, now, time }) {
  const { t } = useTranslation()
  const f = useFormat()
  const id = useId()
  const { track } = day
  const middle = Math.floor(track.length / 2)
  const nearest = now?.altitudeDeg > 0 ? track.reduce((best, p, i) => (Math.abs(angle(p.azimuthDeg, now.azimuthDeg)) < Math.abs(angle(track[best].azimuthDeg, now.azimuthDeg)) ? i : best), 0) : middle
  const [picked, setPicked] = useState(null)
  const index = Math.min(picked ?? nearest, track.length - 1), sun = track[index]
  // Facing the midday sun: south in the north, north in the south.
  const centre = Math.cos(day.noonAzimuthDeg * Math.PI / 180) > 0 ? 0 : 180
  const at = p => [W / 2 + angle(p.azimuthDeg, centre) / 180 * (W / 2 - 24), HORIZON - p.altitudeDeg / 90 * (HORIZON - TOP)]
  const points = track.map(at)
  const path = points.map(([x, y], i) => `${i && Math.abs(x - points[i - 1][0]) < W / 3 ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
  const [x, y] = at(sun)
  const warm = Math.max(0, 1 - sun.altitudeDeg / 22)
  const clock = time(sun)
  const compass = [-90, 0, 90].map(d => ({ d, name: t(directionKey((centre + d + 360) % 360)) }))
  return (
    <div className={styles.live}>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.scene} role="img" aria-label={t('sunPath.view')} direction="ltr">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1F5C99" /><stop offset="1" stopColor="#8FC1E3" /></linearGradient>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2A3E73" /><stop offset="1" stopColor="#EE8A4B" /></linearGradient>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFF1C9" /><stop offset="0.25" stopColor="#FFD36B" stopOpacity="0.6" /><stop offset="1" stopColor="#F5A623" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}s)`} /><rect width={W} height={H} fill={`url(#${id}w)`} opacity={warm} />
        {[30, 60].map(a => { const line = HORIZON - a / 90 * (HORIZON - TOP); return <g key={a}><path d={`M0 ${line}H${W}`} stroke="#fff" strokeOpacity="0.28" strokeDasharray="4 8" /><text x="12" y={line - 6} className={styles.name}>{a}°</text></g> })}
        <path d={path} fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx={x} cy={y} r="95" fill={`url(#${id}g)`} /><circle cx={x} cy={y} r="22" fill="#FFD95E" />
        <path d={`M0 ${HORIZON}Q220 ${HORIZON - 26} 440 ${HORIZON}T${W} ${HORIZON}V${H}H0Z`} fill="#173F3A" />
        <g transform={`translate(${W / 2 - 74} ${HORIZON - 4})`}><path d="M0 42 34 0h114l-34 42Z" fill="#1F4C8C" stroke="#CFE0F3" strokeWidth="2.5" /><path d="M38 42 72 0M76 42 110 0M17 21h114" stroke="#CFE0F3" strokeWidth="1.6" /></g>
        {compass.map(({ d, name }) => <text key={d} x={W / 2 + d / 180 * (W / 2 - 24)} y={H - 14} textAnchor="middle" className={styles.name}>{name}</text>)}
      </svg>
      <div className={styles.controls}>
        <span className={styles.time}>{clock}</span>
        <input type="range" className={styles.range} min="0" max={track.length - 1} value={index} dir="ltr" aria-label={t('sunPath.drag')} aria-valuetext={clock} onChange={e => setPicked(Number(e.target.value))} />
        <span className={styles.high}>{t('units.degrees', { value: f.num(sun.altitudeDeg, 0) })}</span>
      </div>
      <p className={styles.hint}>{t('sunPath.dragHint')}</p>
    </div>
  )
}
