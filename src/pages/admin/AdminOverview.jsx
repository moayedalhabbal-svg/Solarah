import { supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button, ErrorNote, Figures, Loaded, useQuery } from './ui'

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
    const failed = Boolean(total.error || recent.error || total.count == null)
    return { name, table, failed, value: failed ? 'Unknown' : total.count, note: failed ? null : `${recent.count ?? 0} in the last 7 days` }
  }))
  return { data, error: null }
}

export default function AdminOverview() {
  const state = useQuery(loadCounts)
  return (
    <Loaded state={state}>
      {data => {
        const failed = data.filter(d => d.failed).map(d => d.table)
        return (
          <div className={styles.stack}>
            <div><Button onClick={state.reload}>Refresh</Button></div>
            {failed.length > 0 && <ErrorNote>These tables could not be read: {failed.join(', ')}. See System health.</ErrorNote>}
            <Figures items={data} />
          </div>
        )
      }}
    </Loaded>
  )
}
