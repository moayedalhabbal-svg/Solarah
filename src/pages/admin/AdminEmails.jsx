import { supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button, Loaded, Table, useQuery, when } from './ui'

const load = () => supabase.from('email_logs').select('*').order('sent_at', { ascending: false }).limit(50)

// Read-only on purpose. Emails are sent only by the send-email Edge Function,
// whose templates live in its own source code.
export default function AdminEmails() {
  const state = useQuery(load)
  return (
    <div className={styles.stack}>
      <p className={styles.label}>The last 50 emails. Bulk email is not available. The wording is in <code>supabase/functions/send-email</code>.</p>
      <div><Button onClick={state.reload}>Refresh</Button></div>
      <Loaded state={state} empty="Nothing has been logged.">
        {logs => <Table head={['Sent', 'To', 'Type', 'Subject', 'Status']} rows={logs.map(l => ({ key: l.id, cells: [when(l.sent_at), l.recipient_email, l.email_type, l.subject, l.status] }))} />}
      </Loaded>
    </div>
  )
}
