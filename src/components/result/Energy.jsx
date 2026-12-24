import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bars, StackedColumns } from '../charts/Charts.jsx'
import { useFormat } from '../../lib/format.js'
import { Section } from './Parts.jsx'
import styles from './result.module.css'

const COLOURS = { solarToLoad: 'var(--chart-solar)', batteryToLoad: 'var(--chart-battery)', imported: 'var(--chart-grid)', unserved: 'var(--chart-grid)', exported: 'var(--chart-export)' }
const FLOWS = ['solarToLoad', 'batteryToLoad', 'imported', 'unserved', 'exported']
const HOUR_LABELS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))
const total = list => list.reduce((a, b) => a + b, 0)

function DayChart({ design, month }) {
  const { t } = useTranslation()
  const f = useFormat()
  const day = design.energy.typicalDays[month]
  const name = f.months('long')[month]
  const digits = Math.max(...day.load, ...day.exported) < 10 ? 2 : 0
  return (
    <StackedColumns title={t('result.energy.day', { month: name })} unit={t('result.energy.dayUnit')} corner={t('result.energy.hour')}
      summary={t(design.battery ? 'result.energy.daySummaryBattery' : 'result.energy.daySummary', { month: name, share: f.percent((total(day.solarToLoad) + total(day.batteryToLoad)) / total(day.load)) })}
      labels={HOUR_LABELS} format={v => f.num(v, digits)}
      series={FLOWS.map(k => ({ label: t(`result.energy.${k}`), color: COLOURS[k], values: day[k] }))}
      line={{ label: t('result.energy.load'), color: 'var(--chart-line)', values: day.load }} />
  )
}

/** Twelve months of where each kWh went. */
export function YearChart({ design }) {
  const { t } = useTranslation()
  const f = useFormat()
  const { energy: e, demand } = design
  return (
    <StackedColumns title={t('result.energy.year')} unit={t('result.energy.yearUnit')} corner={t('result.energy.month')}
      summary={design.offGrid
        ? t('result.energy.yearSummaryOffGrid', { served: f.kwh(e.servedKwh), unserved: f.kwh(e.unservedKwh) })
        : t('result.energy.yearSummary', { yield: f.kwh(e.annualYieldKwh), used: f.percent(e.selfConsumption), exported: f.kwh(e.exportedKwh) })}
      labels={f.months('short')} format={v => f.num(v)}
      series={FLOWS.map(k => ({ label: t(`result.energy.${k}`), color: COLOURS[k], values: e.monthly[k] }))}
      line={{ label: t('result.energy.load'), color: 'var(--chart-line)', values: demand.monthlyKwh }} />
  )
}

export default function Energy({ design, print = false }) {
  const { t } = useTranslation()
  const f = useFormat()
  const [month, setMonth] = useState(5)
  const { energy: e } = design
  const long = f.months('long')
  const losses = e.losses.filter(l => l.kwhPerKw >= 0.5)
  return (
    <Section id="energy" title={t('result.energy.title')}>
      {print ? <><DayChart design={design} month={0} /><DayChart design={design} month={6} /></> : (
        <>
          <label className={styles.month}>{t('result.energy.month')}{' '}
            <select value={month} onChange={ev => setMonth(Number(ev.target.value))}>{long.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
          </label>
          <DayChart design={design} month={month} />
        </>
      )}
      <p className={styles.small}>{t('result.energy.standardTime')}</p>
      <YearChart design={design} />
      <Bars title={t('result.energy.losses')} unit={t('result.energy.lossesUnit')} corner={t('result.energy.losses')}
        summary={t('result.energy.lossSummary', { sun: f.num(e.irradiationKwhPerM2), yield: f.num(e.specificYieldKwhPerKw), pr: f.percent(e.performanceRatio) })}
        rows={losses.map(l => ({ label: t(`result.energy.loss.${l.name}`), value: l.kwhPerKw }))} format={v => f.num(v)} />
    </Section>
  )
}
