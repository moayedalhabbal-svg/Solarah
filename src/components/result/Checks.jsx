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

/** What needs a look comes first. On the screen, what passed is folded away. */
export default function Checks({ design, print = false }) {
  const { t } = useTranslation()
  const f = useFormat()
  const show = status => design.checks.filter(check => check.status === status).map(check => {
    const Icon = ICONS[check.status]
    return (
      <li key={check.id} data-status={check.status}>
        <Icon size={20} aria-hidden="true" />
        <span><strong>{t(`result.checks.${check.status}`)}.</strong> {sentence(check, design, t, f)}</span>
      </li>
    )
  })
  const open = [...show('fail'), ...show('warn')], passed = show('pass')
  return (
    <Section id="checks" title={t('result.checks.title')} intro={t('result.checks.intro')}>
      {open.length > 0 && <ul className={styles.checks}>{open}</ul>}
      {passed.length > 0 && (print ? <ul className={styles.checks}>{passed}</ul> : (
        <details className={styles.fold} open={open.length === 0}>
          <summary><CircleCheck size={20} aria-hidden="true" /> {t('result.checks.passed', { count: passed.length })}</summary>
          <ul className={styles.checks}>{passed}</ul>
        </details>
      ))}
    </Section>
  )
}
