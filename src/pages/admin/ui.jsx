import { useCallback, useEffect, useState } from 'react'

export const card = { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, padding: '1.25rem' }
export const label = { fontSize: 13, color: 'rgba(255,255,255,0.7)' }
export const button = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', padding: '6px 12px', borderRadius: 6, color: '#fff', fontSize: 13, cursor: 'pointer' }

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

export function ErrorNote({ children }) {
  return <div role="alert" style={{ ...card, borderColor: 'rgba(239,68,68,0.6)', color: '#FF9C8F', fontSize: 14 }}>{children}</div>
}

// Shows loading, failure and empty states before the content.
export function Loaded({ state, empty, children }) {
  if (state.loading) return <div style={label}>Loading…</div>
  if (state.error) return <ErrorNote>Could not load this from the database: {state.error}</ErrorNote>
  if (empty && state.data?.length === 0) return <div style={label}>{empty}</div>
  return children(state.data)
}

export function Table({ head, rows }) {
  return (
    <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
        <thead><tr>{head.map(h => <th key={h} style={{ ...label, padding: '12px 16px' }}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key} style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {cells.map((c, i) => <td key={i} style={{ padding: '12px 16px', verticalAlign: 'top' }}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
