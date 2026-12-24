import { useTranslation } from 'react-i18next'
import { useWidth } from '../../lib/useWidth.js'
import { Figure } from './Charts.jsx'
import styles from './charts.module.css'

const RAD = Math.PI / 180

/** The sky seen from above: north is up, the edge is the horizon, the centre is straight overhead. */
export default function SkyMap({ title, summary, day, others, now, table }) {
  const { t } = useTranslation()
  const [ref, width] = useWidth()
  const size = Math.min(width, 480), centre = size / 2, radius = centre - 34
  const at = ({ altitudeDeg, azimuthDeg }) => {
    const r = radius * (1 - altitudeDeg / 90)
    return [centre + r * Math.sin(azimuthDeg * RAD), centre - r * Math.cos(azimuthDeg * RAD)]
  }
  // The sun may stay up past the point where the track starts and ends, so gaps must not be joined.
  const path = track => track.map((p, i) => {
    const [x, y] = at(p)
    const jump = i > 0 && Math.abs(p.azimuthDeg - track[i - 1].azimuthDeg) > 90 && p.altitudeDeg < 1 && track[i - 1].altitudeDeg < 1
    return `${i === 0 || jump ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  }).join('')
  const marks = day.hours.filter(h => h.altitudeDeg > 1)
  // Each hour label sits beside the track, on the side away from the centre. Crowded ones are left out.
  const beside = (h, i) => {
    const [x, y] = at(h)
    const [ax, ay] = at(marks[Math.max(0, i - 1)]), [bx, by] = at(marks[Math.min(marks.length - 1, i + 1)])
    const length = Math.hypot(bx - ax, by - ay) || 1
    const nx = (ay - by) / length, ny = (bx - ax) / length
    const outward = nx * (x - centre) + ny * (y - centre)
    const side = Math.abs(outward) > 3 ? Math.sign(outward) : Math.sign(ny) || 1
    const gap = side * (12 + 12 * Math.abs(nx))
    return [x + nx * gap, y + ny * gap + 4]
  }
  const labelled = marks.reduce((kept, h, i) => {
    const [x, y] = beside(h, i)
    const onCompass = [0, 90, 180, 270].some(a => Math.hypot(centre + (radius + 18) * Math.sin(a * RAD) - x, centre - (radius + 18) * Math.cos(a * RAD) - y) < 26)
    return !onCompass && kept.every(k => Math.hypot(k.x - x, k.y - y) > 42) ? [...kept, { ...h, x, y }] : kept
  }, [])
  const awayFromSun = Math.cos(day.noonAzimuthDeg * RAD) > 0 ? 1 : -1
  const legend = [{ label: t('sunPath.chosenDay'), color: 'var(--chart-solar)', line: true }, ...others.map(o => ({ label: o.label, color: o.color, line: true }))]
  return (
    <Figure title={title} unit={t('sunPath.skyHow')} summary={summary} legend={legend} table={table}>
      <div ref={ref} dir="ltr" className={styles.plot}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`${title}. ${summary}`} style={{ display: 'block', margin: '0 auto' }}>
          {[0, 30, 60].map(altitude => <circle key={altitude} cx={centre} cy={centre} r={radius * (1 - altitude / 90)} fill="none" className={altitude ? styles.grid : styles.axis} />)}
          <path d={`M${centre},${centre - radius}V${centre + radius}M${centre - radius},${centre}H${centre + radius}`} className={styles.grid} />
          {[0, 90, 180, 270].map(azimuth => {
            const r = radius + 18
            return <text key={azimuth} x={centre + r * Math.sin(azimuth * RAD)} y={centre - r * Math.cos(azimuth * RAD) + 5} textAnchor="middle" fontSize={14} fontWeight={600} className={styles.tick}>{t(`sunPath.compass.${azimuth}`)}</text>
          })}
          {[30, 60].map(altitude => <text key={altitude} x={centre + 4} y={centre + awayFromSun * radius * (1 - altitude / 90) - 4} fontSize={12} className={styles.tick}>{altitude}°</text>)}
          {others.map(o => <path key={o.label} d={path(o.track)} fill="none" stroke={o.color} strokeWidth={2} />)}
          <path d={path(day.track)} fill="none" stroke="var(--chart-solar)" strokeWidth={3} strokeLinejoin="round" />
          {marks.map(h => { const [x, y] = at(h); return <circle key={h.ms} cx={x} cy={y} r={4} fill="var(--chart-solar)" className={styles.ring} /> })}
          {labelled.map(h => <text key={h.ms} x={h.x} y={h.y} textAnchor="middle" fontSize={12} className={styles.mark}>{h.time}</text>)}
          {now && now.altitudeDeg > 0 && <circle cx={at(now)[0]} cy={at(now)[1]} r={9} fill="none" stroke="var(--text-1)" strokeWidth={2.5} />}
        </svg>
      </div>
    </Figure>
  )
}
