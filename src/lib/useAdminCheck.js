import { useEffect, useState } from 'react'

async function askDatabase(id) {
  const { supabase } = await import('./supabase')
  const { data, error } = await supabase.rpc('check_is_admin')
  if (!error) return data === true
  // An older database without that function still has the role in the profile.
  console.warn('check_is_admin failed, reading the profile instead:', error.message)
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', id).single()
  return profile?.role === 'admin'
}

/** Asks the database whether this user is an administrator. The database checks again on every admin request. */
export function useAdminCheck(user) {
  const [state, setState] = useState({ id: undefined, isAdmin: false })
  const id = user === undefined ? undefined : user?.id ?? null
  useEffect(() => {
    if (id === undefined) return
    if (id === null) { setState({ id, isAdmin: false }); return }
    let current = true
    const answer = isAdmin => { if (current) setState({ id, isAdmin }) }
    askDatabase(id).then(answer, () => answer(false))
    return () => { current = false }
  }, [id])
  return { isAdmin: state.id === id && state.isAdmin, loading: id === undefined || state.id !== id }
}
