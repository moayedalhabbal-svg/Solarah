import { useState } from 'react'
import { askAssistant, assistantHealth, supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button, Facts, Figures, Loaded, Table, useQuery, when } from './ui'

const TABLES = ['profiles', 'reports', 'review_requests', 'engineer_applications', 'engineers', 'waitlist', 'affiliate_clicks', 'email_logs', 'error_logs']

const timed = async work => {
  const start = performance.now()
  const result = await work()
  return { ...result, ms: Math.round(performance.now() - start) }
}

async function loadHealth() {
  const [ping, sizes, mail] = await Promise.all([
    timed(() => supabase.from('profiles').select('id').limit(1)),
    Promise.all(TABLES.map(async table => {
      const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true })
      return [table, error ? 'query failed' : count]
    })),
    supabase.from('email_logs').select('sent_at').order('sent_at', { ascending: false }).limit(1),
  ])
  return { error: null, data: { ping, sizes, mail } }
}
const loadErrors = () => supabase.from('error_logs').select('*, profiles(full_name)').order('occurred_at', { ascending: false }).limit(20)

async function askAi() {
  const { ok, dependencies, model } = await assistantHealth()
  // The assistant can answer without the rate-limit store, only with stricter limits.
  if (!ok) throw new Error(`rate-limit store: ${dependencies.rateLimits}. ${model}: ${dependencies.ai}`)
  const { ms } = await timed(() => askAssistant({ language: 'en', facts: null, messages: [{ role: 'user', content: 'What does a solar inverter do?' }] }))
  return `The rate-limit store and ${model} work. A question was answered in ${ms} ms`
}
async function writeRow() {
  const { data, error } = await supabase.from('health_checks').insert([{}]).select()
  if (error) throw error
  if (!data?.[0]) throw new Error('no row came back')
  const { error: left } = await supabase.from('health_checks').delete().eq('id', data[0].id)
  if (left) throw left
  return 'A row was written and deleted'
}

function Test({ name, run }) {
  const [result, setResult] = useState(null)
  const start = async () => {
    setResult({ busy: true, text: 'Testing…' })
    setResult(await run().then(text => ({ ok: true, text }), error => ({ text: `Failed: ${error.message}` })))
  }
  return (
    <div className={styles.card}>
      <Button onClick={start} disabled={result?.busy}>{name}</Button>
      <p role="status" className={`${styles.label} ${result && !result.busy ? styles[result.ok ? 'good' : 'bad'] : ''}`}>{result?.text ?? 'Not tested yet'}</p>
    </div>
  )
}

export default function AdminHealth() {
  const health = useQuery(loadHealth)
  const errors = useQuery(loadErrors)
  return (
    <div className={styles.stack}>
      <div><Button onClick={() => { health.reload(); errors.reload() }}>Refresh</Button></div>
      <Loaded state={health}>
        {({ ping, sizes, mail }) => (
          <>
            <Figures items={[
              { name: 'Database', value: ping.error ? 'Failed' : `${ping.ms} ms`, note: ping.error?.message ?? 'Query succeeded', state: ping.error ? 'bad' : 'good' },
              { name: 'Last email logged', value: mail.error ? 'Unknown' : mail.data[0] ? when(mail.data[0].sent_at) : 'None', note: mail.error?.message, state: mail.error && 'bad' },
            ]} />
            <section><h2>Rows in each table</h2><Facts items={sizes} /></section>
          </>
        )}
      </Loaded>
      <section>
        <h2>Tests</h2>
        <div className={styles.cards}><Test name="Test the AI assistant" run={askAi} /><Test name="Test writing to the database" run={writeRow} /></div>
      </section>
      <section>
        <h2>Recent errors</h2>
        <Loaded state={errors} empty="No errors have been logged.">
          {list => <Table head={['Time', 'Type', 'Message', 'User']} rows={list.map(e => ({ key: e.id, cells: [when(e.occurred_at), e.error_type || 'Error', <span key="m" className={styles.text}>{e.message}</span>, e.profiles?.full_name || e.user_id?.slice(0, 8) || 'Not signed in'] }))} />}
        </Loaded>
      </section>
    </div>
  )
}
