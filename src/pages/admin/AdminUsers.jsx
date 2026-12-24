import { useCallback, useState } from 'react'
import { Download } from 'lucide-react'
import { downloadCsv } from '../../lib/csv'
import { readReport } from '../../lib/reports.js'
import { supabase } from '../../lib/supabase'
import styles from '../Admin.module.css'
import { Button, day, ErrorNote, Facts, Loaded, Panel, Select, Table, useQuery, when } from './ui'

const PER_PAGE = 25
const ROLES = { All: null, Users: 'user', Engineers: 'engineer', Admins: 'admin' }
const SORTS = {
  Newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
  Oldest: (a, b) => new Date(a.created_at) - new Date(b.created_at),
  'Most reports': (a, b) => b.reports.length - a.reports.length,
}
const loadUsers = () => supabase.from('profiles').select('*, reports(id)')

function UserPanel({ user, onClose }) {
  const load = useCallback(() => supabase.from('reports').select('*').eq('user_id', user.id).order('created_at', { ascending: false }), [user.id])
  const state = useQuery(load)
  return (
    <Panel title={user.full_name || 'No name'} onClose={onClose}>
      <Facts items={[['Role', user.role], ['Country', user.country], ['Joined', when(user.created_at)], ['ID', user.id]]} />
      <section>
        <h2>Saved reports</h2>
        <Loaded state={state} empty="No reports.">
          {reports => <Table head={['Size', 'Type', 'Place', 'Saved']} rows={reports.map(readReport).map(r => ({ key: r.id, cells: [`${r.pvPowerKw ?? '–'} kWp${r.answers ? '' : ' (older version)'}`, r.sector, r.country, day(r.createdAt)] }))} />}
        </Loaded>
      </section>
    </Panel>
  )
}

export default function AdminUsers() {
  const state = useQuery(loadUsers)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('All')
  const [sort, setSort] = useState('Newest')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [problem, setProblem] = useState('')
  const first = change => value => { change(value); setPage(1) }

  const changeRole = async user => {
    const next = window.prompt(`Role of ${user.full_name || user.id}: user, engineer or admin`, user.role)
    if (!next || next === user.role) return
    if (!Object.values(ROLES).includes(next)) { setProblem('The role must be user, engineer or admin.'); return }
    const { error } = await supabase.rpc('admin_update_profile_role', { p_user_id: user.id, p_role: next })
    setProblem(error ? `The role was not changed. Check that the role migration has been applied. ${error.message}` : '')
    state.reload()
  }
  const remove = async user => {
    if (window.prompt('This deletes the profile, not the sign-in account. Remove the account itself in Supabase, Authentication. Type the user ID to confirm:') !== user.id) return
    const { count, error } = await supabase.from('profiles').delete({ count: 'exact' }).eq('id', user.id)
    setProblem(error || !count ? `The profile was not deleted. ${error?.message || 'The database did not allow it.'}` : '')
    state.reload()
  }

  return (
    <div className={styles.stack}>
      {problem && <ErrorNote>{problem}</ErrorNote>}
      <Loaded state={state} empty="No users yet.">
        {users => {
          const text = search.toLowerCase()
          const list = users.filter(u => (!ROLES[role] || u.role === ROLES[role]) && `${u.full_name ?? ''} ${u.id}`.toLowerCase().includes(text)).sort(SORTS[sort])
          const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
          const exportAll = () => downloadCsv('solarah_users.csv', [['ID', 'Name', 'Role', 'Country', 'Joined', 'Reports'], ...list.map(u => [u.id, u.full_name, u.role, u.country, u.created_at, u.reports.length])])
          return (
            <>
              <div className={styles.bar}>
                <label>Name or ID<input type="search" value={search} onChange={e => first(setSearch)(e.target.value)} /></label>
                <Select label="Role" value={role} onChange={first(setRole)} options={Object.keys(ROLES)} />
                <Select label="Order" value={sort} onChange={first(setSort)} options={Object.keys(SORTS)} />
                <Button onClick={exportAll}><Download size={16} aria-hidden="true" /> Export CSV</Button>
              </div>
              <Table head={['User', 'Role', 'Country', 'Joined', 'Reports', 'Actions']} rows={list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(u => ({ key: u.id, cells: [
                <span key="n">{u.full_name || 'No name'}<span className={styles.sub}>{u.id.slice(0, 8)}</span></span>,
                u.role, u.country || '–', day(u.created_at), u.reports.length,
                <span key="a" className={styles.actions}>
                  <Button onClick={() => setSelected(u)}>View</Button>
                  <Button onClick={() => changeRole(u)}>Change role</Button>
                  <Button danger onClick={() => remove(u)}>Delete profile</Button>
                </span>,
              ] }))} />
              <div className={styles.bar}>
                <span className={styles.label}>{list.length} users, page {page} of {pages}</span>
                <Button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </>
          )
        }}
      </Loaded>
      {selected && <UserPanel key={selected.id} user={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
