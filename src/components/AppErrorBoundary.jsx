import React from 'react'
import i18n from '../i18n'
import page from '../styles/page.module.css'

async function record(error) {
  const { supabase } = await import('../lib/supabase')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const { error: failed } = await supabase.from('error_logs').insert([{
    user_id: user.id,
    error_type: error instanceof Error ? error.name : 'ReactError',
    message: `Unhandled rendering error at ${window.location.pathname}`,
  }])
  if (failed) throw failed
}

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    record(error).catch(() => console.warn('Application error log could not be saved'))
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <main role="alert" className={page.wrap}>
        <h1>{i18n.t('appError.title')}</h1>
        <p className={page.lead}>{i18n.t('appError.description')}</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>{i18n.t('appError.reload')}</button>
      </main>
    )
  }
}
