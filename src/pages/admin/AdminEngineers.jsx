import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Field } from '../../components/form/Fields.jsx'
import styles from '../Admin.module.css'
import { Button, ErrorNote, Loaded, Table, useQuery } from './ui'

const loadEngineers = () => supabase
  .from('engineers')
  .select('id, name, role, region, tags, languages, licence_body, profile_url, active, verified, consented_at')
  .order('name')

const list = value => value.split(',').map(s => s.trim()).filter(Boolean)

export default function AdminEngineers() {
  const state = useQuery(loadEngineers)
  const [editing, setEditing] = useState(null)
  const [problem, setProblem] = useState('')

  const save = async e => {
    e.preventDefault()
    const form = new FormData(e.target)
    const text = key => form.get(key).trim() || null
    const show = form.has('identity') && form.has('consent')
    const row = {
      name: text('name'), role: text('role'), region: text('region'), licence_body: text('licence_body'),
      profile_url: text('profile_url'), tags: list(form.get('tags')), languages: list(form.get('languages')),
      active: show, verified: form.has('identity'),
      consented_at: form.has('consent') ? editing.consented_at || new Date().toISOString() : null,
    }
    const query = editing.id
      ? supabase.from('engineers').update(row).eq('id', editing.id)
      : supabase.from('engineers').insert([{ id: crypto.randomUUID(), ...row }])
    const { data, error } = await query.select('id')
    if (error || !data?.length) { setProblem(`Not saved. ${error?.message || 'No row was changed.'}`); return }
    setProblem(''); setEditing(null); state.reload()
  }

  return (
    <div className={styles.stack}>
      <p className={styles.label}>
        A person appears on the site only when both boxes are ticked: you checked their identity and qualification, and they agreed in writing to be listed.
      </p>
      <div><Button onClick={() => { setProblem(''); setEditing({}) }}>Add engineer</Button></div>
      {problem && <ErrorNote>{problem}</ErrorNote>}

      {editing && (
        <form key={editing.id || 'new'} onSubmit={save} className={`${styles.card} ${styles.form}`}>
          <Field label="Full name" name="name" defaultValue={editing.name} maxLength={100} required />
          <Field label="Role" name="role" defaultValue={editing.role} />
          <Field label="Region" name="region" defaultValue={editing.region} />
          <Field label="Licence or registration body" name="licence_body" defaultValue={editing.licence_body} />
          <Field label="Professional profile link" name="profile_url" type="url" defaultValue={editing.profile_url} />
          <Field label="Specialities, separated by commas" name="tags" defaultValue={editing.tags?.join(', ')} />
          <Field label="Languages, separated by commas" name="languages" defaultValue={editing.languages?.join(', ')} />
          <p><label><input type="checkbox" name="identity" defaultChecked={editing.verified} /> I checked their identity and qualification</label></p>
          <p><label><input type="checkbox" name="consent" defaultChecked={Boolean(editing.consented_at)} /> They agreed in writing to be listed</label></p>
          <Button type="submit">Save</Button>{' '}
          <Button onClick={() => setEditing(null)}>Cancel</Button>
        </form>
      )}

      <Loaded state={state} empty="No engineers have been added.">
        {engineers => (
          <Table
            head={['Name', 'Role', 'Licence', 'Shown on site', 'Actions']}
            rows={engineers.map(e => ({ key: e.id, cells: [
              e.name, e.role, e.licence_body,
              e.active && e.verified && e.consented_at ? 'Yes' : 'No',
              <Button key="edit" onClick={() => { setProblem(''); setEditing(e) }}>Edit</Button>,
            ] }))}
          />
        )}
      </Loaded>
    </div>
  )
}
