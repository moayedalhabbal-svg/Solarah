import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import FormField from '../../components/FormField'
import { button, card, ErrorNote, label, Loaded, Table, useQuery } from './ui'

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <p style={{ ...label, maxWidth: 640 }}>
        A person appears on the site only when both boxes are ticked: you checked their identity and qualification, and they agreed in writing to be listed.
      </p>
      <div><button style={button} onClick={() => { setProblem(''); setEditing({}) }}>Add engineer</button></div>
      {problem && <ErrorNote>{problem}</ErrorNote>}

      {editing && (
        <form key={editing.id || 'new'} onSubmit={save} style={{ ...card, maxWidth: 560 }}>
          <FormField label="Full name" name="name" defaultValue={editing.name} maxLength={100} required />
          <FormField label="Role" name="role" defaultValue={editing.role} />
          <FormField label="Region" name="region" defaultValue={editing.region} />
          <FormField label="Licence or registration body" name="licence_body" defaultValue={editing.licence_body} />
          <FormField label="Professional profile link" name="profile_url" type="url" defaultValue={editing.profile_url} />
          <FormField label="Specialities, separated by commas" name="tags" defaultValue={editing.tags?.join(', ')} />
          <FormField label="Languages, separated by commas" name="languages" defaultValue={editing.languages?.join(', ')} />
          <p><label><input type="checkbox" name="identity" defaultChecked={editing.verified} /> I checked their identity and qualification</label></p>
          <p><label><input type="checkbox" name="consent" defaultChecked={Boolean(editing.consented_at)} /> They agreed in writing to be listed</label></p>
          <button type="submit" style={button}>Save</button>{' '}
          <button type="button" style={button} onClick={() => setEditing(null)}>Cancel</button>
        </form>
      )}

      <Loaded state={state} empty="No engineers have been added.">
        {engineers => (
          <Table
            head={['Name', 'Role', 'Licence', 'Shown on site', '']}
            rows={engineers.map(e => ({ key: e.id, cells: [
              e.name, e.role, e.licence_body,
              e.active && e.verified && e.consented_at ? 'Yes' : 'No',
              <button key="edit" style={button} onClick={() => { setProblem(''); setEditing(e) }}>Edit</button>,
            ] }))}
          />
        )}
      </Loaded>
    </div>
  )
}
