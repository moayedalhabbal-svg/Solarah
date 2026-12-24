import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download } from 'lucide-react'
import { downloadCsv } from '../../lib/csv'
import { readReport } from '../../lib/reports.js'
import { supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button, day, Facts, Loaded, Panel, Select, Table, useQuery } from './ui'

const load = async () => {
  const { data, error } = await supabase.from('reports').select('*, profiles(full_name)').order('created_at', { ascending: false })
  return { error, data: data?.map(row => ({ ...readReport(row), user: row.profiles?.full_name || 'No name', analysis: row.ai_analysis })) }
}
const money = (value, currency) => (value == null ? '–' : `${currency} ${Math.round(value).toLocaleString('en-GB')}`)
const payback = years => (years == null ? 'Not repaid in 25 years' : `${years} years`)
const SECTORS = ['All', 'residential', 'commercial', 'industrial']

export default function AdminReports() {
  const navigate = useNavigate()
  const state = useQuery(load)
  const [sector, setSector] = useState('All')
  const [country, setCountry] = useState('All')
  const [selected, setSelected] = useState(null)
  const open = answers => navigate('/system-design', { state: { answers, kind: 'saved' } })
  return (
    <div className={styles.stack}>
      <Loaded state={state} empty="No reports have been saved.">
        {reports => {
          const list = reports.filter(r => (sector === 'All' || r.sector === sector) && (country === 'All' || (r.country || 'Unknown') === country))
          const exportAll = () => downloadCsv('solarah_reports.csv', [
            ['ID', 'User', 'Sector', 'Size kWp', 'Region', 'City', 'Cost', 'Cost currency', 'Saving a year', 'Saving currency', 'Created At'],
            ...list.map(r => [r.id, r.user, r.sector, r.pvPowerKw, r.country, r.city, r.cost, r.costCurrency, r.saving, r.savingCurrency, r.createdAt]),
          ])
          return (
            <>
              <div className={styles.bar}>
                <Select label="Type" value={sector} onChange={setSector} options={SECTORS} />
                <Select label="Country" value={country} onChange={setCountry} options={['All', ...new Set(reports.map(r => r.country || 'Unknown'))]} />
                <Button onClick={exportAll}><Download size={16} aria-hidden="true" /> Export CSV</Button>
              </div>
              <Table head={['User', 'Type', 'Size', 'Place', 'Price and payback', 'Saved', 'Actions']} rows={list.map(r => ({ key: r.id, cells: [
                r.user, r.sector,
                <span key="s">{r.pvPowerKw ?? '–'} kWp<span className={styles.sub}>{r.batteryKwh ?? '–'} kWh battery</span></span>,
                <span key="p">{r.city}<span className={styles.sub}>{r.country}</span></span>,
                <span key="m">{money(r.cost, r.costCurrency)}<span className={styles.sub}>{payback(r.paybackYears)}</span></span>,
                day(r.createdAt),
                <span key="a" className={styles.actions}><Button onClick={() => setSelected(r)}>View</Button>{r.answers && <Button onClick={() => open(r.answers)}>Open design</Button>}</span>,
              ] }))} />
            </>
          )
        }}
      </Loaded>
      {selected && (
        <Panel key={selected.id} title="Report" onClose={() => setSelected(null)}>
          <Facts items={[
            ['User', selected.user], ['Type', selected.sector], ['Size, kWp', selected.pvPowerKw], ['Panels', selected.panelCount], ['Battery, kWh', selected.batteryKwh], ['Use a day, kWh', selected.dailyKwh],
            ['Price', money(selected.cost, selected.costCurrency)], ['Saving a year', money(selected.saving, selected.savingCurrency)], ['Payback', payback(selected.paybackYears)],
          ]} />
          {selected.answers
            ? <div><Button onClick={() => open(selected.answers)}>Open the design and its drawings</Button></div>
            : <p className={styles.label}>Made with an older version of the calculator. The numbers are as saved and the design cannot be opened.</p>}
          {selected.analysis && <section><h2>AI text saved with it</h2><p className={styles.text}>{selected.analysis}</p></section>}
        </Panel>
      )}
    </div>
  )
}
