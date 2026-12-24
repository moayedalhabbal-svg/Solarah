import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { assumptionRows } from '../../lib/assumptionRows.js'
import { useFormat } from '../../lib/format.js'
import { DataTable, Section } from './Parts.jsx'
import styles from './result.module.css'
import Source from './Source.jsx'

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
      <p className={styles.small}><Link to="/methodology">{a('method')}</Link></p>
      {children}
      <DataTable caption={a('title')} columns={[a('item'), a('value'), a('source'), a('confidence')]}
        rows={rows.map(r => [t(`assume.${r.id}`), r.value, <Source key="s" record={r.record} />, a(`levels.${r.record.confidence}`)])} />
    </Section>
  )
}
