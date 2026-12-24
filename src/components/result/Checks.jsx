import { useTranslation } from 'react-i18next'
import { CircleAlert, CircleCheck, CircleX } from 'lucide-react'
import { useFormat } from '../../lib/format.js'
import { Section } from './Parts.jsx'
import styles from './result.module.css'

const ICONS = { pass: CircleCheck, warn: CircleAlert, fail: CircleX }
const DROPS = new Set(['dcVoltageDrop', 'acVoltageDrop', 'mainCable'])

function sentence({ id, status, value, limit }, design, t, f) {
  if (DROPS.has(id) && value === null) return t(`checks.${id}None`)
  if (id === 'roofFit') return t(value === 'unknown' ? 'checks.roofFitUnknown' : status === 'warn' ? 'checks.roofFitWarn' : 'checks.roofFit')
  const show = {
    coldVoltage: f.peakVolts, mpptWindow: f.volts, batteryVoltage: f.volts, trackerCurrent: f.percent, dcAcRatio: v => f.num(v, 2),
    dcVoltageDrop: v => f.percent(v, 1), acVoltageDrop: v => f.percent(v, 1), mainCable: v => f.percent(v, 1),
    backup: v => f.num(v, 1), reliability: v => f.percent(v, 1), payback: f.years, smallSystemPrice: f.kwp, gridStudy: v => f.kw(v, 0),
  }[id] ?? String
  const text = t(`checks.${id}`, { value: show(value), limit: show(limit) })
  return id === 'dcAcRatio' ? `${text} ${t(`checks.dcAcRatioReason.${design.inverter.ratioReason}`)}`.trim() : text
}

export default function Checks({ design }) {
  const { t } = useTranslation()
  const f = useFormat()
  const order = ['fail', 'warn', 'pass']
  const list = [...design.checks].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
  return (
    <Section id="checks" title={t('result.checks.title')} intro={t('result.checks.intro')}>
      <ul className={styles.checks}>
        {list.map(check => {
          const Icon = ICONS[check.status]
          return (
            <li key={check.id} data-status={check.status}>
              <Icon size={20} aria-hidden="true" />
              <span><strong>{t(`result.checks.${check.status}`)}.</strong> {sentence(check, design, t, f)}</span>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
