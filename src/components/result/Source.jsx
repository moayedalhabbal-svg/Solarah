import { useTranslation } from 'react-i18next'
import { SOURCES } from '../../data/sources.js'
import { useFormat } from '../../lib/format.js'
import styles from './result.module.css'

/** Where a value comes from: the document with its year and reading date, and any note. */
export default function Source({ record }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const found = SOURCES[record.source]
  const url = found?.url ?? record.url
  const note = i18n.getResourceBundle(i18n.language, 'notes')?.[record.note]
  return (
    <>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" lang="en" dir="ltr">{found?.name ?? t('result.details.datasheet')}</a> : t(record.confidence === 'user' ? 'result.assumptions.you' : 'result.assumptions.ours')}
      {found && <span className={styles.muted}> ({found.year}, {t('result.assumptions.read', { date: f.date(found.accessed) })})</span>}
      {record.note && <span className={styles.rowNote} lang={note ? undefined : 'en'} dir="auto">{note ?? record.note}</span>}
    </>
  )
}
