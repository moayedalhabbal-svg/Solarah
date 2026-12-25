import { useTranslation } from 'react-i18next'
import { ClipboardCheck, FileCheck, Gauge, HardHat, MapPin, Scale, TriangleAlert, UtilityPole, Wrench } from 'lucide-react'
import { SOURCES } from '../../data/sources.js'
import { useFormat } from '../../lib/format.js'
import { ISOLATION_STEPS, roadmap } from '../../lib/roadmap.js'
import { Section } from './Parts.jsx'
import styles from './result.module.css'

function Cited({ id }) {
  const { t } = useTranslation()
  const { name, url } = SOURCES[id]
  return <span className={styles.cited}>{t('next.source')} <a href={url} target="_blank" rel="noopener noreferrer" lang="en" dir="ltr">{name}</a></span>
}

const ICONS = { survey: MapPin, quotes: Scale, permission: FileCheck, install: HardHat, test: ClipboardCheck, connection: UtilityPole, upkeep: Wrench }

/** What happens after this design, and what keeps the people who build it alive. */
export default function NextSteps({ design, print = false }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const { country } = design.site
  const steps = roadmap(design, f)
  const volts = f.peakVolts(design.inverter.coldVocV)
  const order = (
    <>
      <p>{t('next.safety.order')}</p>
      <ol>{ISOLATION_STEPS.map(id => <li key={id}>{t(`next.safety.${id}`)}</li>)}</ol>
      <p>{t('next.safety.after')} <Cited id="smaIsolation" /></p>
      <p>{t('next.safety.manual')}</p>
    </>
  )
  return (
    <Section id="next" title={t('next.title')} intro={t('next.intro')}>
      <div className={styles.safety}>
        <h3><TriangleAlert size={20} aria-hidden="true" /> {t('next.safety.title')}</h3>
        <p>{t('next.safety.who')} <Cited id="smaPeople" /></p>
        <p><strong>{t('next.safety.live', { volts })}</strong> {t('next.safety.liveWhy')} <Cited id="smaSafety" /></p>
        <p><strong>{t('next.safety.load')}</strong> {t('next.safety.loadWhy')} <Cited id="trinaManual" /></p>
        {print ? order : <details className={styles.fold}><summary>{t('next.safety.how')}</summary>{order}</details>}
      </div>
      <ol className={styles.road}>
        {steps.map((step, i) => {
          const Icon = ICONS[step.id] ?? Gauge
          const points = (
            <ul>
              {step.points.map((p, j) => (
                <li key={p.id}>
                  {t(`next.points.${p.id}`, { ...p.values, country: i18n.language === 'ar' ? country.nameAr : country.name })}
                  {/* Neighbours from the same source share one citation. */}
                  {p.source && step.points[j + 1]?.source !== p.source && <Cited id={p.source} />}
                </li>
              ))}
            </ul>
          )
          return (
            <li key={step.id}>
              <span className={styles.roadIcon}><Icon size={22} aria-hidden="true" /></span>
              {print ? <div><h3>{t(`next.steps.${step.id}`)}</h3>{points}</div> : (
                <details open={i === 0}>
                  <summary><h3>{t(`next.steps.${step.id}`)}</h3><span>{t(`next.short.${step.id}`)}</span></summary>
                  {points}
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
