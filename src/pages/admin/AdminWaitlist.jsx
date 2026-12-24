import { useState } from 'react'
import { Download } from 'lucide-react'
import { Bars, StackedColumns } from '../../components/charts/Charts.jsx'
import { downloadCsv } from '../../lib/csv'
import { supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button, ErrorNote, Figures, Loaded, Select, Table, useQuery, when } from './ui'

const DAY_MS = 86400000
const SORTS = {
  Newest: (a, b) => new Date(b.joined_at) - new Date(a.joined_at),
  Oldest: (a, b) => new Date(a.joined_at) - new Date(b.joined_at),
  Country: (a, b) => (a.country || '').localeCompare(b.country || ''),
}
const load = () => supabase.from('waitlist').select('*')
const count = (list, key) => list.reduce((all, x) => all.set(key(x), (all.get(key(x)) ?? 0) + 1), new Map())

export default function AdminWaitlist() {
  const state = useQuery(load)
  const [sort, setSort] = useState('Newest')
  const [problem, setProblem] = useState('')

  const remove = async row => {
    if (!window.confirm(`Delete ${row.email}?`)) return
    const { error } = await supabase.from('waitlist').delete().eq('id', row.id)
    setProblem(error ? `Not deleted: ${error.message}` : '')
    state.reload()
  }
  return (
    <div className={styles.stack}>
      {problem && <ErrorNote>{problem}</ErrorNote>}
      <Loaded state={state} empty="Nobody has subscribed yet.">
        {people => {
          const since = days => people.filter(p => new Date(p.joined_at) >= Date.now() - days * DAY_MS).length
          const countries = [...count(people, p => p.country || 'Unknown')].sort((a, b) => b[1] - a[1])
          const perDay = count(people, p => p.joined_at.slice(0, 10))
          const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - (29 - i) * DAY_MS).toISOString().slice(0, 10))
          const exportAll = () => downloadCsv('solarah_waitlist.csv', [['ID', 'Name', 'Email', 'Country', 'Joined At'], ...people.map(p => [p.id, p.name, p.email, p.country, p.joined_at])])
          return (
            <>
              <Figures items={[{ name: 'Total', value: people.length }, { name: 'Last 7 days', value: since(7) }, { name: 'Last 30 days', value: since(30) }]} />
              <StackedColumns title="New subscribers" unit="People a day, last 30 days" corner="Day" labels={days.map(d => d.slice(5))} format={v => String(Math.round(v * 10) / 10)}
                series={[{ label: 'Subscribers', color: 'var(--chart-solar)', values: days.map(d => perDay.get(d) ?? 0) }]} />
              <Bars title="Countries" unit="People, ten largest" corner="Country" rows={countries.slice(0, 10).map(([label, value]) => ({ label, value }))} format={String} />
              <div className={styles.bar}>
                <Select label="Order" value={sort} onChange={setSort} options={Object.keys(SORTS)} />
                <Button onClick={exportAll}><Download size={16} aria-hidden="true" /> Export CSV</Button>
              </div>
              <Table head={['Name', 'Email', 'Country', 'Joined', 'Actions']} rows={[...people].sort(SORTS[sort]).map(p => ({ key: p.id, cells: [p.name, p.email, p.country || '–', when(p.joined_at), <Button key="d" danger onClick={() => remove(p)}>Delete</Button>] }))} />
            </>
          )
        }}
      </Loaded>
    </div>
  )
}
