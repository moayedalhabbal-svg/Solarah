import { useState } from 'react'
import { supabase } from '../../lib/supabase'

const ACTIONS = [
  { table: 'waitlist', title: 'Clear waitlist', detail: 'Permanently deletes every waitlist signup.', phrase: 'DELETE ALL' },
  { table: 'affiliate_clicks', title: 'Clear product link clicks', detail: 'Permanently deletes the click history.', phrase: 'RESET CLICKS' },
]

// Engine constants are versioned in the source code with their references,
// so they are deliberately not editable here.
export default function AdminSettings() {
  const [message, setMessage] = useState(null)

  const run = async ({ table, phrase }) => {
    if (window.prompt(`Type "${phrase}" to confirm. This cannot be undone.`) !== phrase) return
    const { count, error } = await supabase.from(table).delete({ count: 'exact' }).not('id', 'is', null)
    setMessage(error
      ? { ok: false, text: `Nothing was confirmed as deleted: ${error.message}` }
      : { ok: true, text: `${count ?? 0} rows deleted from ${table}.` })
  }

  return (
    <div style={{ maxWidth: 800, border: '1px solid rgba(239,68,68,0.3)', borderRadius: 12, padding: '1.5rem' }}>
      <h2 style={{ fontSize: 16, color: '#FF8A7A', marginBottom: '1rem' }}>Danger zone</h2>
      {message && <p role="status" style={{ color: message.ok ? '#6FDC9A' : '#FF8A7A', fontSize: 14, marginBottom: '1rem' }}>{message.text}</p>}
      {ACTIONS.map(action => (
        <div key={action.table} style={{ display: 'flex', gap: 16, justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{action.title}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{action.detail}</div>
          </div>
          <button className="btn-secondary" onClick={() => run(action)}>{action.title}</button>
        </div>
      ))}
    </div>
  )
}
