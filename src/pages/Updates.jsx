import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { subscribeToUpdates } from '../lib/supabase'
import { Field } from '../components/form/Fields.jsx'
import { isEmail } from '../lib/email.js'
import { Mail } from 'lucide-react'
import PageHero from '../components/PageHero.jsx'
import styles from '../styles/page.module.css'

export default function Updates() {
  const { t } = useTranslation()
  const [form, setForm] = useState({ name: '', email: '', country: '' })
  const [state, setState] = useState({ busy: false, error: '', done: false })
  const bind = key => ({ value: form[key], onChange: e => setForm(f => ({ ...f, [key]: e.target.value })) })

  const submit = async e => {
    e.preventDefault()
    const problem = !form.name.trim() ? t('forms.fillRequired') : !isEmail(form.email) ? t('forms.badEmail') : ''
    if (problem) { setState({ busy: false, error: problem, done: false }); return }
    setState({ busy: true, error: '', done: false })
    const { error } = await subscribeToUpdates({
      name: form.name.trim(), email: form.email.trim(), country: form.country.trim(),
    }).catch(error => ({ error }))
    if (error) console.error('Email was not stored:', error.message)
    setState({ busy: false, error: error ? t('updates.notSaved') : '', done: !error })
  }

  return (
    <main>
      <PageHero photo="sunset" icon={Mail} label={t('footer.updates')} title={t('updates.title')} text={t('updates.intro')} />
      <div className={styles.wrap}>
      {state.done ? (
        <div className={`${styles.card} ${styles.success}`} role="status">
          <h2>{t('updates.savedTitle')}</h2>
          <p>{t('updates.savedText')}</p>
          <Link to="/calculator">{t('updates.toCalculator')}</Link>
        </div>
      ) : (
        <form className={styles.card} onSubmit={submit} noValidate>
          <Field label={t('forms.name')} maxLength={100} autoComplete="name" required {...bind('name')} />
          <Field label={t('forms.email')} type="email" maxLength={254} autoComplete="email" required {...bind('email')} />
          <Field label={t('forms.countryOptional')} maxLength={80} autoComplete="country-name" {...bind('country')} />
          {state.error && <div className={styles.error} role="alert">{state.error}</div>}
          <button type="submit" className={`btn-primary ${styles.submit}`} disabled={state.busy}>{state.busy ? t('forms.sending') : t('updates.join')}</button>
          <p>{t('updates.privacy')} <Link to="/privacy">{t('footer.privacy')}</Link></p>
        </form>
      )}
      </div>
    </main>
  )
}
