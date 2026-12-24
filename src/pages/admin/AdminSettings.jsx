import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button } from './ui'

const ACTIONS = [
  { table: 'waitlist', title: 'Clear update subscribers', detail: 'Permanently deletes every update subscriber.', phrase: 'DELETE ALL' },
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
    <section className={`${styles.card} ${styles.danger} ${styles.stack}`}>
      <h2>Permanent deletion</h2>
      {message && <p role="status" className={message.ok ? styles.good : styles.bad}>{message.text}</p>}
      {ACTIONS.map(action => (
        <div key={action.table}>
          <p className={styles.label}>{action.detail}</p>
          <Button danger onClick={() => run(action)}>{action.title}</Button>
        </div>
      ))}
    </section>
  )
}
