import { supabase } from '../../lib/supabase'
import { button, card, ErrorNote, label, useQuery } from './ui'

const TABLES = [
  ['Users', 'profiles', 'created_at'],
  ['Update subscribers', 'waitlist', 'joined_at'],
  ['Saved reports', 'reports', 'created_at'],
  ['Review requests', 'review_requests', 'created_at'],
  ['Engineer applications', 'engineer_applications', 'created_at'],
  ['Product link clicks', 'affiliate_clicks', 'clicked_at'],
]

const countRows = (table, column, since) => {
  const query = supabase.from(table).select('*', { count: 'exact', head: true })
  return since ? query.gte(column, since) : query
}

async function loadCounts() {
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString()
  const data = await Promise.all(TABLES.map(async ([name, table, column]) => {
    const [total, recent] = await Promise.all([countRows(table, column), countRows(table, column, weekAgo)])
    const failed = total.error || recent.error || total.count == null
    return { name, table, total: total.count, recent: recent.count, failed: Boolean(failed) }
  }))
  return { data, error: null }
}

export default function AdminOverview() {
  const { data, loading, error, reload } = useQuery(loadCounts)
  if (loading) return <div style={label}>Loading…</div>
  if (error) return <ErrorNote>Could not load the overview: {error}</ErrorNote>
  const failed = data.filter(d => d.failed).map(d => d.table)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div><button style={button} onClick={reload}>Refresh</button></div>
      {failed.length > 0 && <ErrorNote>These tables could not be read: {failed.join(', ')}. See System Health.</ErrorNote>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        {data.map(d => (
          <div key={d.table} style={card}>
            <div style={label}>{d.name}</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: '6px 0' }}>{d.failed ? 'Unknown' : d.total}</div>
            {!d.failed && <div style={label}>{d.recent ?? 0} in the last 7 days</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
