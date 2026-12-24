import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { HelpCircle } from 'lucide-react'
import styles from './result.module.css'

export function Section({ id, title, intro, children }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.heading}>{title}</h2>
      {intro && <p className={styles.intro}>{intro}</p>}
      {children}
    </section>
  )
}

/** A label with a short explanation that opens on request. */
export function Term({ name, children }) {
  const { t } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <>
      <span className={styles.term}>
        {children}
        <button type="button" className={styles.help} aria-expanded={open} aria-controls={id} aria-label={`${t('terms.open')} ${typeof children === 'string' ? children : ''}`} onClick={() => setOpen(o => !o)}>
          <HelpCircle size={16} aria-hidden="true" />
        </button>
      </span>
      <span id={id} hidden={!open} className={styles.explain}>{t(`terms.${name}`)}</span>
    </>
  )
}

/** A table that turns into one block per row on a phone. columns: [{ label, end }], rows: arrays of cells. */
export function DataTable({ caption, columns, rows, highlight = -1, plain = false }) {
  return (
    <div className={plain ? styles.scroll : undefined} {...(plain && { tabIndex: 0, role: 'group', 'aria-label': caption })}>
      <table className={plain ? styles.plainTable : styles.dataTable}>
        {caption && <caption className={styles.hidden}>{caption}</caption>}
        <thead><tr>{columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} data-chosen={r === highlight || undefined}>
              {row.map((cell, i) => (i
                ? <td key={i} data-label={columns[i]}>{cell}</td>
                : <th key={i} scope="row">{cell}</th>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
