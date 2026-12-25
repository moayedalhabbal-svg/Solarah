import { useTranslation } from 'react-i18next'
import { BatteryCharging, BatteryWarning, Star } from 'lucide-react'
import { useFormat } from '../../lib/format.js'
import { DataTable, Section } from './Parts.jsx'
import styles from './result.module.css'

/** The sizes that were compared: cards on the screen, a table on paper. */
export default function Options({ design, print = false }) {
  const { t } = useTranslation()
  const f = useFormat()
  const { finance: m, offGrid, energy } = design
  const money = value => f.money(value, m.currency)
  const chosen = {
    reason: `chosen_${design.goal}`, pvPowerKw: design.pvPowerKw, panelCount: design.panelCount, batteryKwh: design.battery?.usableKwh ?? 0, capex: m.capex,
    annualSaving: m.annualSaving, npv: m.npv, simplePaybackYears: m.simplePaybackYears, selfSufficiency: energy.selfSufficiency, servedShare: offGrid?.servedShare,
  }
  const list = [chosen, ...design.alternatives]
  const saves = m.annualSaving !== null
  const o = key => t(`result.options.${key}`)
  const size = x => f.list([f.kwp(x.pvPowerKw), f.panels(x.panelCount)])
  const facts = x => [
    ['cost', money(x.capex)], ...(saves ? [['saving', money(x.annualSaving)], ['payback', f.years(x.simplePaybackYears)], ['npv', money(x.npv)]] : []),
    ['covered', f.percent(offGrid ? x.servedShare : x.selfSufficiency, offGrid ? 1 : 0)],
  ]
  const battery = x => (x.batteryKwh ? f.kwh(x.batteryKwh) : o('noBattery'))
  const why = x => t(`result.options.reasons.${x.reason}`)
  return (
    <Section id="options" title={o('title')} intro={list.length === 1 ? o('only') : null}>
      {print ? (
        <DataTable caption={o('title')} columns={[o('option'), o('battery'), ...facts(chosen).map(([id]) => o(id)), o('why')]} highlight={0}
          rows={list.map((x, i) => [<>{i === 0 && <span className={styles.tag}>{o('chosen')}</span>}{size(x)}</>, battery(x), ...facts(x).map(([, value]) => value), why(x)])} />
      ) : (
        <div className={styles.cards}>
          {list.map((x, i) => (
            <article key={i} className={styles.card} data-chosen={i === 0 || undefined}>
              {i === 0 && <p className={styles.best}><Star size={14} aria-hidden="true" /> {o('chosen')}</p>}
              <h3>{size(x)}</h3>
              <dl>
                <div><dt>{x.batteryKwh ? <BatteryCharging size={16} aria-hidden="true" /> : <BatteryWarning size={16} aria-hidden="true" />} {o('battery')}</dt><dd>{battery(x)}</dd></div>
                {facts(x).map(([id, value]) => <div key={id}><dt>{o(id)}</dt><dd>{value}</dd></div>)}
                <div className={styles.why}><dt className={styles.hidden}>{o('why')}</dt><dd>{why(x)}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      )}
      {saves && <p className={styles.small}>{t('result.options.note', { rate: f.percent(m.discountRate, 1) })}</p>}
    </Section>
  )
}
