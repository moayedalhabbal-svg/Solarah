import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWidth } from '../../lib/useWidth.js'
import styles from './charts.module.css'

const FONT = 12
const MAX_BAR = 24

/** Clean axis values that cover min to max. */
export function niceTicks(min, max, count = 4) {
  // A flat chart still needs an axis with some height.
  const span = max - min > 1e-6 ? max - min : 1, end = min + span
  const raw = span / count, power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map(m => m * power).find(s => s >= raw - 1e-12)
  const ticks = []
  for (let v = Math.floor(min / step) * step; v < end + step * (1 - 1e-6); v += step) ticks.push(Math.abs(v) < step / 1e6 ? 0 : v)
  return ticks
}

export function Figure({ title, unit, summary, legend, table, children }) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <figure className={styles.figure} aria-labelledby={id}>
      <figcaption>
        <h3 id={id} className={styles.title}>{title}</h3>
        <p className={styles.unit}>{unit}</p>
      </figcaption>
      {legend && (
        <ul className={styles.legend}>
          {legend.map(item => <li key={item.label}><span className={item.line ? styles.lineKey : styles.key} style={{ background: item.color }} /> {item.label}</li>)}
        </ul>
      )}
      {children}
      {summary && <p className={styles.summary}>{summary}</p>}
      <details className={styles.table}>
        <summary>{t('result.table')}</summary>
        <div className={styles.scroll} tabIndex={0} role="group" aria-label={title}>
          <table>
            <thead><tr>{table.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((row, r) => <tr key={r}>{row.map((cell, i) => (i ? <td key={i}>{cell}</td> : <th key={i} scope="row">{cell}</th>))}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

const roundedTop = (x, y, w, h, r) => `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`

/** Stacked columns with an optional line. Arrow keys, touch or hover move the readout. */
export function StackedColumns({ title, unit, summary, labels, series, line, format, height = 240, corner = '' }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState(null)
  const shown = series.filter(s => s.values.some(v => v > 0))
  const totals = labels.map((_, i) => shown.reduce((sum, s) => sum + s.values[i], 0))
  const ticks = niceTicks(0, Math.max(...totals, ...(line?.values ?? [0]), 1e-9))
  const top = ticks.at(-1)
  const left = 12 + Math.max(...ticks.map(v => format(v).length)) * 7, bottom = 24, padTop = 8
  const plotW = Math.max(60, width - left - 8), plotH = height - bottom - padTop
  const band = plotW / labels.length, bar = Math.min(MAX_BAR, Math.max(2, band - 2))
  // Leave out labels that would run into each other.
  const labelEvery = Math.ceil((Math.max(...labels.map(l => l.length)) * 7 + 6) / band)
  const y = v => padTop + plotH * (1 - v / top)
  const middle = i => left + band * (i + 0.5)
  const move = e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    setActive(i => (i === null ? 0 : (i + step + labels.length) % labels.length))
  }
  const all = line ? [...shown, { ...line, line: true }] : shown
  return (
    <Figure title={title} unit={unit} summary={summary} legend={all.length > 1 ? all : null}
      table={{ head: [corner, ...all.map(s => s.label)], rows: labels.map((l, i) => [l, ...all.map(s => format(s.values[i]))]) }}>
      <div ref={ref} dir="ltr" className={styles.plot}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={`${title}. ${summary ?? ''}`} tabIndex={0} onKeyDown={move} onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)}
          onPointerMove={e => {
            const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - left) / band)
            setActive(i >= 0 && i < labels.length ? i : null)
          }}>
          {ticks.map(v => (
            <g key={v}>
              <line x1={left} x2={width - 8} y1={y(v)} y2={y(v)} className={v === 0 ? styles.axis : styles.grid} />
              <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize={FONT} className={styles.tick}>{format(v)}</text>
            </g>
          ))}
          {active !== null && <rect x={left + band * active} y={padTop} width={band} height={plotH} className={styles.band} />}
          {labels.map((label, i) => {
            let base = 0
            const parts = shown.filter(s => s.values[i] > 0)
            return (
              <g key={i}>
                {parts.map((s, k) => {
                  const from = base
                  base += s.values[i]
                  const h = Math.max(0, y(from) - y(base) - (k ? 2 : 0))
                  if (h < 0.5) return null
                  const x = middle(i) - bar / 2
                  const isTop = k === parts.length - 1
                  return isTop && h > 4 && bar > 8
                    ? <path key={s.label} d={roundedTop(x, y(base), bar, h, 4)} fill={s.color} />
                    : <rect key={s.label} x={x} y={y(base)} width={bar} height={h} fill={s.color} />
                })}
                {i % labelEvery === 0 && <text x={middle(i)} y={height - 7} textAnchor="middle" fontSize={FONT} className={styles.tick}>{label}</text>}
              </g>
            )
          })}
          {line && <polyline points={line.values.map((v, i) => `${middle(i)},${y(v)}`).join(' ')} className={styles.line} stroke={line.color} />}
        </svg>
      </div>
      <p className={styles.readout} aria-live="polite">
        {active === null ? '\u00a0' : <><strong>{labels[active]}</strong> {all.map(s => <span key={s.label}>{s.label}: {format(s.values[active])}</span>)}</>}
      </p>
    </Figure>
  )
}

/** Horizontal bars, one value each. */
export function Bars({ title, unit, summary, rows, format, corner = '' }) {
  const top = Math.max(...rows.map(r => r.value), 1e-9)
  return (
    <Figure title={title} unit={unit} summary={summary} table={{ head: [corner, unit], rows: rows.map(r => [r.label, format(r.value)]) }}>
      <ul className={styles.bars}>
        {rows.map(r => (
          <li key={r.label}>
            <span className={styles.barLabel}>{r.label}</span>
            <span className={styles.barTrack}><span className={styles.bar} style={{ inlineSize: `${r.value / top * 100}%` }} /></span>
            <span className={styles.barValue}>{format(r.value)}</span>
          </li>
        ))}
      </ul>
    </Figure>
  )
}

/** Low to high range around one expected value. rows: [{ label, low, high }] */
export function Ranges({ title, unit, summary, rows, expected, format, head }) {
  const { t, i18n } = useTranslation()
  const [ref, width] = useWidth()
  const rtl = i18n.dir() === 'rtl'
  const values = rows.flatMap(r => [r.low, r.high]).concat(expected, 0)
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const x = v => 8 + (width - 16) * (v - min) / span
  const rowH = 62
  // Text starts at the reading side. In right-to-left text that point is the right edge.
  const text = { x: rtl ? width - 8 : 8, direction: rtl ? 'rtl' : 'ltr' }
  return (
    <Figure title={title} unit={unit} summary={summary} table={{ head, rows: rows.map(r => [r.label, format(r.low), format(r.high)]) }}>
      <div ref={ref} className={styles.plot} dir="ltr">
        <svg viewBox={`0 0 ${width} ${rows.length * rowH}`} width={width} height={rows.length * rowH} role="img" aria-label={`${title}. ${summary}`}>
          {rows.map((r, i) => {
            const [low, high] = [r.low, r.high].sort((a, b) => a - b), y = i * rowH + 22
            return (
              <g key={r.label}>
                <text {...text} y={y - 8} fontSize={13} className={styles.tick}>
                  <tspan className={styles.name}>{r.label}</tspan>{'  '}<tspan>{t('result.range', { low: `\u2066${format(low)}\u2069`, high: `\u2066${format(high)}\u2069` })}</tspan>
                </text>
                <rect x={x(low)} y={y + 4} width={Math.max(2, x(high) - x(low))} height={12} rx={4} fill="var(--chart-solar)" />
                <line x1={x(0)} x2={x(0)} y1={y} y2={y + 20} className={styles.axis} />
                <line x1={x(expected)} x2={x(expected)} y1={y} y2={y + 20} className={styles.reference} />
              </g>
            )
          })}
        </svg>
      </div>
    </Figure>
  )
}

/** One line over years, with the zero line marked. */
export function YearLine({ title, unit, summary, values, format, tickFormat, head }) {
  const [ref, width] = useWidth()
  const height = 220
  const ticks = niceTicks(Math.min(...values, 0), Math.max(...values, 0))
  const low = ticks[0], top = ticks.at(-1)
  const left = 12 + Math.max(...ticks.map(v => tickFormat(v).length)) * 7
  const x = i => left + (width - left - 12) * i / (values.length - 1)
  const y = v => 8 + (height - 34) * (1 - (v - low) / (top - low))
  return (
    <Figure title={title} unit={unit} summary={summary} table={{ head, rows: values.map((v, i) => [String(i), format(v)]) }}>
      <div ref={ref} className={styles.plot} dir="ltr">
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={`${title}. ${summary}`}>
          {ticks.map(v => (
            <g key={v}>
              <line x1={left} x2={width - 8} y1={y(v)} y2={y(v)} className={v === 0 ? styles.axis : styles.grid} />
              <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize={FONT} className={styles.tick}>{tickFormat(v)}</text>
            </g>
          ))}
          <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} className={styles.line} stroke="var(--chart-solar)" />
          {values.map((_, i) => i % 5 === 0 && <text key={i} x={x(i)} y={height - 7} textAnchor="middle" fontSize={FONT} className={styles.tick}>{i}</text>)}
          <circle cx={x(values.length - 1)} cy={y(values.at(-1))} r={4} fill="var(--chart-solar)" />
        </svg>
      </div>
    </Figure>
  )
}
