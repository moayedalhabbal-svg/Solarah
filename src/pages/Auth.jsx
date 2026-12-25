import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Photo from '../components/Photo.jsx'
import { Field } from '../components/form/Fields.jsx'
import { resetPassword, setPassword, signIn, signInWithGoogle, signUp } from '../lib/supabase'
import styles from './Auth.module.css'

const MIN_PASSWORD = 8
// Answers from Supabase that have their own explanation. Any other gives a general one.
const KNOWN_ERRORS = ['invalid_credentials', 'email_not_confirmed', 'weak_password', 'over_email_send_rate_limit', 'over_request_rate_limit', 'email_address_invalid', 'same_password']

function problemsIn(mode, { name, email, password }) {
  const found = {}
  if (mode === 'signup' && !name.trim()) found.name = ['name']
  if (mode !== 'newPassword' && !/^\S+@\S+\.\S+$/.test(email.trim())) found.email = ['email']
  if (mode === 'signin' && !password) found.password = ['password']
  if ((mode === 'signup' || mode === 'newPassword') && password.length < MIN_PASSWORD) found.password = ['passwordLength', { count: MIN_PASSWORD }]
  return found
}

/** Sign in, sign up, ask for a reset link, and choose a new password after following that link. */
export default function Auth({ onAuth, recovering, onRecovered }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  // Set by the page that asked for a sign-in, never by the address bar.
  const next = useLocation().state?.returnUrl ?? '/dashboard'
  const [chosen, setChosen] = useState('signin')
  const mode = recovering ? 'newPassword' : chosen
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [tried, setTried] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(null)

  const problems = tried ? problemsIn(mode, form) : {}
  const field = key => ({ value: form[key], onChange: e => setForm(f => ({ ...f, [key]: e.target.value })), problem: problems[key] && [`auth.${problems[key][0]}`, problems[key][1]] })
  const change = to => { setChosen(to); setError(null); setTried(false); setSent(null) }
  const failed = e => setError(KNOWN_ERRORS.includes(e.code) ? e.code : 'other')

  const actions = {
    signin: async email => {
      const { data, error: e } = await signIn(email, form.password)
      if (e) return failed(e)
      onAuth(data.user); navigate(next)
    },
    signup: async email => {
      const { data, error: e } = await signUp(email, form.password, form.name.trim())
      if (e) return failed(e)
      // Without a session the address must be confirmed first.
      if (!data.session) return setSent('verify')
      onAuth(data.user); navigate(next)
    },
    forgot: async email => {
      const { error: e } = await resetPassword(email)
      if (e) return failed(e)
      setSent('reset')
    },
    newPassword: async () => {
      const { error: e } = await setPassword(form.password)
      if (e) return failed(e)
      onRecovered(); navigate('/dashboard')
    },
  }
  const submit = async e => {
    e.preventDefault()
    setTried(true); setError(null)
    if (Object.keys(problemsIn(mode, form)).length) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    // A dropped connection throws instead of returning an error.
    await actions[mode](form.email.trim()).catch(() => setError('offline'))
    setBusy(false)
  }
  const google = async () => {
    setBusy(true); setError(null)
    const { error: e } = await signInWithGoogle().catch(() => ({ error: {} }))
    if (e) { failed(e); setBusy(false) }
  }

  if (sent) return (
    <main className={styles.wrap}>
      <Photo name="roof" className={styles.photo} eager />
      <div className={styles.shade} />
      <div className={styles.card} role="status">
        <h1 className={styles.title}>{t(`auth.${sent}Title`)}</h1>
        <p className={styles.sub}>{t(`auth.${sent}Text`)} <bdi className={styles.email}>{form.email.trim()}</bdi></p>
        <p className={styles.sub}>{t('auth.spam')}</p>
        <button type="button" className="btn-secondary" onClick={() => change('signin')}>{t('auth.back')}</button>
      </div>
    </main>
  )

  return (
    <main className={styles.wrap}>
      <Photo name="roof" className={styles.photo} eager />
      <div className={styles.shade} />
      <div className={styles.card}>
        <h1 className={styles.title}>{t(`auth.title.${mode}`)}</h1>
        <p className={styles.sub}>{t(`auth.intro.${mode}`)}</p>
        {(mode === 'signin' || mode === 'signup') && (
          <>
            <button type="button" className={styles.google} onClick={google} disabled={busy}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 001 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {t('auth.google')}
            </button>
            <p className={styles.or}>{t('auth.or')}</p>
          </>
        )}
        <form onSubmit={submit} noValidate>
          {mode === 'signup' && <Field label={t('auth.name')} autoComplete="name" maxLength={80} {...field('name')} />}
          {mode !== 'newPassword' && <Field label={t('auth.email')} type="email" autoComplete="email" dir="ltr" {...field('email')} />}
          {mode !== 'forgot' && (
            <Field label={t(mode === 'newPassword' ? 'auth.newPassword' : 'auth.password')} type="password" dir="ltr" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              hint={mode === 'signin' ? null : t('auth.passwordHint', { count: MIN_PASSWORD })} {...field('password')} />
          )}
          {error && <p className={styles.error} role="alert">{t(`auth.errors.${error}`)}</p>}
          <button type="submit" className={`btn-primary ${styles.submit}`} disabled={busy}>{t(busy ? 'auth.busy' : `auth.submit.${mode}`)}</button>
        </form>
        {mode === 'signin' && <button type="button" className={styles.link} onClick={() => change('forgot')}>{t('auth.forgot')}</button>}
        {mode !== 'newPassword' && (
          <button type="button" className={styles.link} onClick={() => change(mode === 'signin' ? 'signup' : 'signin')}>{t(mode === 'signin' ? 'auth.toSignup' : 'auth.toSignin')}</button>
        )}
        <Link className={styles.link} to="/calculator">{t('auth.skip')}</Link>
      </div>
    </main>
  )
}
