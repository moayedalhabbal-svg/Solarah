import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { ErrorNote, Loaded, Table, useQuery } from './ui'

const loadRequests = () => supabase.from('review_requests').select('*').order('created_at', { ascending: false })
const loadApplications = () => supabase.from('engineer_applications').select('*').order('created_at', { ascending: false })

function Inbox({ title, table, load, statuses, empty, head, cells }) {
  const state = useQuery(load)
  const [problem, setProblem] = useState('')

  const setStatus = async (id, status) => {
    const { data, error } = await supabase.from(table).update({ status }).eq('id', id).select('id')
    setProblem(error || !data?.length ? `The status was not changed. ${error?.message || 'No row was updated.'}` : '')
    state.reload()
  }

  return (
    <section>
      <h2 style={{ fontSize: 18, margin: '0 0 1rem' }}>{title}</h2>
      {problem && <ErrorNote>{problem}</ErrorNote>}
      <Loaded state={state} empty={empty}>
        {items => (
          <Table
            head={['Received', 'From', ...head, 'Status']}
            rows={items.map(item => ({ key: item.id, cells: [
              <span key="date">{new Date(item.created_at).toLocaleString()}<br />{item.id.slice(0, 8).toUpperCase()}</span>,
              <span key="from">{item.name}<br /><a href={`mailto:${item.email}`} style={{ color: '#F5A623' }}>{item.email}</a><br />{item.country}</span>,
              ...cells(item),
              <select key="status" aria-label="Status" value={item.status} onChange={e => setStatus(item.id, e.target.value)}>
                {statuses.map(s => <option key={s}>{s}</option>)}
              </select>,
            ] }))}
          />
        )}
      </Loaded>
    </section>
  )
}

const text = { whiteSpace: 'pre-wrap', maxWidth: 420, display: 'block' }

export default function AdminReviews() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <Inbox
        title="Review requests" table="review_requests" load={loadRequests} statuses={['new', 'assigned', 'closed']}
        empty="No review requests yet." head={['Project', 'Question']}
        cells={r => [
          r.project_type,
          <span key="q" style={text}>{r.message}{r.design_inputs && <details><summary>Design inputs</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(r.design_inputs, null, 1)}</pre></details>}</span>,
        ]}
      />
      <Inbox
        title="Engineer applications" table="engineer_applications" load={loadApplications} statuses={['new', 'accepted', 'declined']}
        empty="No applications yet." head={['Qualification', 'Message']}
        cells={a => [
          <span key="q" style={text}>{a.qualification}<br />{a.licence}<br />{/^https?:\/\//.test(a.profile_url || '') && <a href={a.profile_url} target="_blank" rel="noopener noreferrer" style={{ color: '#F5A623' }}>Profile</a>}</span>,
          <span key="m" style={text}>{a.message}</span>,
        ]}
      />
    </div>
  )
}
