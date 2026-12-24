import { useTranslation } from 'react-i18next'
import { Ranges, YearLine } from '../charts/Charts.jsx'
import { useFormat } from '../../lib/format.js'
import { DataTable, Section, Term } from './Parts.jsx'
import styles from './result.module.css'

export default function Money({ design, print = false }) {
  const { t } = useTranslation()
  const f = useFormat()
  const { finance: m, sensitivity } = design
  const { currency } = m
  const money = value => f.money(value, currency)
  const k = key => t(`result.money.${key}`)
  const saves = m.annualSaving !== null
  const facts = [
    m.billBefore !== null && ['billBefore', money(m.billBefore)], m.billAfter !== null && ['billAfter', money(m.billAfter)],
    saves && ['npv', money(m.npv), 'npv'], saves && ['irr', m.irr === null ? k('noIrr') : f.percent(m.irr, 1), 'irr'],
    saves && ['discounted', f.years(m.discountedPaybackYears)], ['lcoe', f.price(m.lcoePerKwh, currency), 'lcoe'],
  ].filter(Boolean)
  const running = [-m.capex, ...m.rows.map(r => r.running)]
  const spread = s => Math.abs(s.high.npv - s.low.npv)
  const effects = [...sensitivity].sort((a, b) => spread(b) - spread(a))
  const label = s => t(`result.money.factors.${s.name}`, { change: f.percent(s.change) })
  const table = (
    <DataTable plain caption={k('title')} columns={[k('year'), k('saving'), k('maintenance'), k('replacement'), k('net'), k('running')]}
      rows={m.rows.map(r => [r.year, money(r.saving), money(r.maintenance), money(r.replacement), money(r.net), money(r.running)])} />
  )
  return (
    <Section id="money" title={k('title')} intro={k('terms')}>
      <dl className={styles.facts}>
        {facts.map(([id, value, term]) => <div key={id}><dt>{term ? <Term name={term}>{k(id)}</Term> : k(id)}</dt><dd>{value}</dd></div>)}
      </dl>
      {saves && (
        <>
          <YearLine title={k('cumulative')} unit={t('result.money.cumulativeUnit', { currency })} values={running} format={money} tickFormat={f.estimate} head={[k('year'), k('running')]}
            summary={t('result.money.cumulativeSummary', { capex: money(m.capex), end: money(running.at(-1)), years: m.years })} />
          <Ranges title={k('sensitivity')} unit={t('result.money.sensitivityUnit', { currency })} expected={m.npv} format={f.estimate}
            rows={effects.map(s => ({ label: label(s), low: s.low.npv, high: s.high.npv }))} head={[k('factor'), k('low'), k('high')]}
            summary={`${t('result.money.sensitivitySummary', { factor: label(effects[0]) })} ${t('result.money.sensitivityKey')}`} />
        </>
      )}
      {print ? table : <details className={styles.more}><summary>{k('table')}</summary>{table}</details>}
    </Section>
  )
}
