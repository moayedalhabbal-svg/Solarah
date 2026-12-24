import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import styles from '../Admin.module.css'

// Runs a query (must be a stable function). A failed query gives an error, never an empty list.
export function useQuery(query) {
  const [state, setState] = useState({ loading: true, data: null, error: '' })
  const reload = useCallback(async () => {
    try {
      const { data, error } = await query()
      setState({ loading: false, data: error ? null : data, error: error?.message || '' })
    } catch (error) {
      setState({ loading: false, data: null, error: error.message })
    }
  }, [query])
  useEffect(() => { reload() }, [reload])
  return { ...state, reload }
}

export const Button = ({ danger, ...props }) => <button type="button" className={styles.button} data-danger={danger || undefined} {...props} />

export function ErrorNote({ children }) {
  return <p role="alert" className={`${styles.card} ${styles.danger} ${styles.bad}`}>{children}</p>
}

const ROW_LIMIT = 1000 // the most rows Supabase returns for one query

// Shows loading, failure and empty states before the content.
export function Loaded({ state, empty, children }) {
  if (state.loading) return <p className={styles.label} role="status">Loading…</p>
  if (state.error) return <ErrorNote>Could not load this from the database: {state.error}</ErrorNote>
  if (empty && state.data?.length === 0) return <p className={styles.label}>{empty}</p>
  if (state.data?.length !== ROW_LIMIT) return children(state.data)
  return <><p className={styles.label} role="status">Only {ROW_LIMIT} rows are shown and counted here, because the database sends no more at once.</p>{children(state.data)}</>
}

export function Table({ head, rows }) {
  return (
    <div className={styles.table} tabIndex={0} role="group" aria-label="Table">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map(({ key, cells }) => <tr key={key}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export function Figures({ items }) {
  return (
    <div className={styles.cards}>
      {items.map(({ name, value, note, state }) => (
        <div key={name} className={styles.card}>
          <div className={styles.label}>{name}</div>
          <div className={styles.value}>{value}</div>
          {note && <div className={`${styles.label} ${state ? styles[state] : ''}`}>{note}</div>}
        </div>
      ))}
    </div>
  )
}

export const Facts = ({ items }) => <dl className={styles.facts}>{items.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value ?? '–'}</dd></div>)}</dl>

export function Select({ label, value, onChange, options }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>
}

/** Details at the side of the page. The browser's dialog handles Escape and keyboard focus. */
export function Panel({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} className={styles.panel} aria-label={title} onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current.close() }}>
      <div className={styles.panelHead}><h2>{title}</h2><Button aria-label="Close" onClick={() => ref.current.close()}><X size={18} aria-hidden="true" /></Button></div>
      <div className={styles.stack}>{children}</div>
    </dialog>
  )
}

export const when = value => new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
export const day = value => new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' })
