import { useTranslation } from 'react-i18next'
import { useFormat } from '../../lib/format.js'
import { DataTable, Section } from './Parts.jsx'
import styles from './result.module.css'

export default function Options({ design }) {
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
  const columns = [o('option'), o('battery'), o('cost'), ...(saves ? [o('saving'), o('payback'), o('npv')] : []), o('covered'), o('why')]
  const rows = list.map((x, i) => [
    <>{i === 0 && <span className={styles.tag}>{o('chosen')}</span>}{f.list([f.kwp(x.pvPowerKw), f.panels(x.panelCount)])}</>,
    x.batteryKwh ? f.kwh(x.batteryKwh) : o('noBattery'), money(x.capex),
    ...(saves ? [money(x.annualSaving), f.years(x.simplePaybackYears), money(x.npv)] : []),
    f.percent(offGrid ? x.servedShare : x.selfSufficiency, offGrid ? 1 : 0), t(`result.options.reasons.${x.reason}`),
  ])
  return (
    <Section id="options" title={o('title')} intro={list.length === 1 ? o('only') : null}>
      <DataTable caption={o('title')} columns={columns} rows={rows} highlight={0} />
      {saves && <p className={styles.small}>{t('result.options.note', { rate: f.percent(m.discountRate, 1) })}</p>}
    </Section>
  )
}
