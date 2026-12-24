import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const cardStyle = { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '1.25rem' }
const cell = { padding: '12px' }

// Read-only on purpose. Emails are sent only by the send-email Edge Function,
// whose templates live in its own source code.
export default function AdminEmails() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadLogs = useCallback(async () => {
    setLoading(true)
    const { data, error: err } = await supabase
      .from('email_logs').select('*').order('sent_at', { ascending: false }).limit(50)
    setError(err ? err.message : '')
    setLogs(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { loadLogs() }, [loadLogs])

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Email log (last 50)</h2>
        <button className="btn-ghost" onClick={loadLogs} aria-label="Refresh email log"><i className="ti ti-refresh" aria-hidden="true" /></button>
      </div>
      <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginBottom: '1rem' }}>
        Bulk email is not available. Email wording is edited in <code>supabase/functions/send-email</code>.
      </p>
      {error && <p role="alert" style={{ color: '#FF8A7A', fontSize: 13 }}>Could not load the email log: {error}</p>}
      {loading ? <p>Loading logs...</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
            <thead>
              <tr>{['Sent at', 'Recipient', 'Type', 'Subject', 'Status'].map(h => <th key={h} style={cell}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {!error && logs.length === 0 && <tr><td colSpan="5" style={cell}>Nothing has been logged.</td></tr>}
              {logs.map(l => (
                <tr key={l.id} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <td style={cell}>{new Date(l.sent_at).toLocaleString()}</td>
                  <td style={cell}>{l.recipient_email}</td>
                  <td style={cell}>{l.email_type}</td>
                  <td style={cell}>{l.subject}</td>
                  <td style={cell}>{l.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
