import { useTranslation } from 'react-i18next'
import { useFormat } from '../../lib/format.js'
import { verdictLines } from '../../lib/verdict.js'
import { Term } from './Parts.jsx'
import styles from './result.module.css'

export default function Summary({ design }) {
  const { t } = useTranslation()
  const f = useFormat()
  const { finance: m, energy, range, emissions, offGrid } = design
  const money = value => f.money(value, m.currency)
  const between = (low, high) => (low === high ? t('result.rangeSame') : t('result.range', { low, high }))
  const [sentence, ...verdict] = verdictLines(design, t, f)
  const saves = m.annualSaving !== null
  const stats = [
    { id: 'cost', term: 'cost', value: money(m.capex), note: between(money(range.high.capex), money(range.low.capex)) },
    saves && { id: 'saving', value: money(m.annualSaving), note: between(money(range.low.annualSaving), money(range.high.annualSaving)) },
    saves && { id: 'payback', term: 'payback', value: f.years(m.simplePaybackYears), note: range.high.simplePaybackYears !== null && between(f.years(range.high.simplePaybackYears), f.years(range.low.simplePaybackYears)) },
    !saves && { id: 'lcoe', term: 'lcoe', value: f.price(m.lcoePerKwh, m.currency) },
    { id: 'share', term: 'share', value: f.percent(offGrid ? offGrid.servedShare : energy.selfSufficiency) },
    { id: 'yield', value: f.kwh(energy.annualYieldKwh), note: between(f.kwh(range.low.annualYieldKwh), f.kwh(range.high.annualYieldKwh)) },
    emissions && { id: 'co2', value: t('result.tonnes', { value: f.estimate(emissions.tonnesPerYear) }) },
  ].filter(Boolean)
  return (
    <>
      <p className={styles.sentence}>{sentence}</p>
      {verdict.length > 0 && <p className={styles.verdict}>{verdict.join(' ')}</p>}
      <dl className={styles.stats}>
        {stats.map(s => (
          <div key={s.id} className={styles.stat}>
            <dt>{s.term ? <Term name={s.term}>{t(`result.stat.${s.id}`)}</Term> : t(`result.stat.${s.id}`)}</dt>
            <dd className={styles.value}>{s.value}</dd>
            {s.note && <dd className={styles.note}>{s.note}</dd>}
          </div>
        ))}
      </dl>
      <p className={styles.small}>{t('result.rangeNote')}</p>
    </>
  )
}
