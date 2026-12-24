import { useTranslation } from 'react-i18next'
import { SOURCES } from '../../data/sources.js'
import { assumptionRows } from '../../lib/assumptionRows.js'
import { useFormat } from '../../lib/format.js'
import { DataTable, Section } from './Parts.jsx'
import styles from './result.module.css'

function Source({ record }) {
  const { t } = useTranslation()
  const f = useFormat()
  const found = SOURCES[record.source]
  const url = found?.url ?? record.url
  return (
    <>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" lang="en" dir="ltr">{found?.name ?? t('result.details.datasheet')}</a> : t(record.confidence === 'user' ? 'result.assumptions.you' : 'result.assumptions.ours')}
      {found && <span className={styles.muted}> ({found.year}, {t('result.assumptions.read', { date: f.date(found.accessed) })})</span>}
      {record.note && <span className={styles.rowNote} lang="en" dir="auto">{record.note}</span>}
    </>
  )
}

export default function Assumptions({ design, children }) {
  const { t } = useTranslation()
  const f = useFormat()
  const a = key => t(`result.assumptions.${key}`)
  const { weatherOrigin, city, cityKm } = design.site
  const rows = assumptionRows(design, { t, f })
  const { i18n } = useTranslation()
  const cityName = city && (i18n.language === 'ar' ? city.nameAr : city.name)
  return (
    <Section id="assumptions" title={a('title')} intro={weatherOrigin && t(`result.weather.${weatherOrigin}`, { city: cityName, km: f.num(cityKm) })}>
      {children}
      <DataTable caption={a('title')} columns={[a('item'), a('value'), a('source'), a('confidence')]}
        rows={rows.map(r => [t(`assume.${r.id}`), r.value, <Source key="s" record={r.record} />, a(`levels.${r.record.confidence}`)])} />
    </Section>
  )
}
