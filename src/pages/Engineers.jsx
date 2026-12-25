import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CircleCheck, Users } from 'lucide-react'
import { getVerifiedEngineers, submitEngineerApplication, submitReviewRequest } from '../lib/supabase'
import { Field } from '../components/form/Fields.jsx'
import { DemoEngineers } from '../components/Demo.jsx'
import PageHero from '../components/PageHero.jsx'
import { SHOW_DEMO } from '../data/demo.js'
import { isEmail } from '../lib/email.js'
import styles from '../styles/page.module.css'

const PROJECT_TYPES = ['home', 'business', 'factory', 'offgrid', 'other']
const clean = value => value.trim() || null

function useForm(initial) {
  const [form, setForm] = useState(initial)
  const bind = key => ({ value: form[key], onChange: e => setForm(f => ({ ...f, [key]: e.target.value })) })
  const bindCheck = key => ({ checked: form[key], onChange: e => setForm(f => ({ ...f, [key]: e.target.checked })) })
  return { form, bind, bindCheck }
}

// Shows a reference only after the database accepted the row.
function useSubmit(t) {
  const [state, setState] = useState({ busy: false, error: '', reference: '' })
  const run = async (problem, action) => {
    if (problem) { setState({ busy: false, error: problem, reference: '' }); return }
    setState({ busy: true, error: '', reference: '' })
    const { reference, error } = await action().catch(error => ({ error }))
    if (error) console.error('Form was not stored:', error.message)
    setState({ busy: false, error: error ? t('review.notSaved') : '', reference: reference || '' })
  }
  return { ...state, run }
}

function Saved({ title, text, reference }) {
  return (
    <div className={`${styles.card} ${styles.success}`} role="status">
      <h2>{title}</h2>
      <p>{text}</p>
      <p>{reference}</p>
    </div>
  )
}

function ReviewForm({ user, designInputs }) {
  const { t } = useTranslation()
  const { form, bind, bindCheck } = useForm({
    name: user?.user_metadata?.full_name || '', email: user?.email || '', country: '',
    projectType: 'home', message: '', attach: true, consent: false,
  })
  const { busy, error, reference, run } = useSubmit(t)
  if (reference) return <Saved title={t('review.savedTitle')} text={t('review.savedText')} reference={t('review.reference', { reference })} />

  const submit = e => {
    e.preventDefault()
    const problem = !form.name.trim() || !form.message.trim() ? t('forms.fillRequired')
      : !isEmail(form.email) ? t('forms.badEmail')
      : !form.consent ? t('forms.needConsent') : ''
    run(problem, () => submitReviewRequest({
      user_id: user?.id || null,
      name: form.name.trim(), email: form.email.trim(), country: clean(form.country),
      project_type: form.projectType, message: form.message.trim(),
      design_inputs: designInputs && form.attach ? designInputs : null,
      consented_at: new Date().toISOString(),
    }))
  }

  return (
    <form className={styles.card} onSubmit={submit} noValidate>
      <Field label={t('forms.name')} maxLength={100} autoComplete="name" required {...bind('name')} />
      <Field label={t('forms.email')} type="email" maxLength={254} autoComplete="email" required {...bind('email')} />
      <Field label={t('forms.countryOptional')} maxLength={80} autoComplete="country-name" {...bind('country')} />
      <Field as="select" label={t('review.projectType')} {...bind('projectType')}>
        {PROJECT_TYPES.map(type => <option key={type} value={type}>{t(`review.types.${type}`)}</option>)}
      </Field>
      <Field as="textarea" rows={5} label={t('review.question')} maxLength={2000} required placeholder={t('review.questionHint')} {...bind('message')} />
      {designInputs && (
        <label className={styles.check}><input type="checkbox" {...bindCheck('attach')} /><span>{t('review.attach')}</span></label>
      )}
      <label className={styles.check}><input type="checkbox" {...bindCheck('consent')} /><span>{t('review.consent')}</span></label>
      {error && <div className={styles.error} role="alert">{error}</div>}
      <button type="submit" className={`btn-primary ${styles.submit}`} disabled={busy}>{busy ? t('forms.sending') : t('review.send')}</button>
    </form>
  )
}

function ApplyForm({ user }) {
  const { t } = useTranslation()
  const { form, bind, bindCheck } = useForm({
    name: user?.user_metadata?.full_name || '', email: user?.email || '', country: '',
    qualification: '', licence: '', profileUrl: '', message: '', consent: false,
  })
  const { busy, error, reference, run } = useSubmit(t)
  if (reference) return <Saved title={t('apply.savedTitle')} text={t('apply.savedText')} reference={t('review.reference', { reference })} />

  const submit = e => {
    e.preventDefault()
    const problem = !form.name.trim() || !form.country.trim() || !form.qualification.trim() ? t('forms.fillRequired')
      : !isEmail(form.email) ? t('forms.badEmail')
      : form.profileUrl.trim() && !/^https?:\/\/\S+$/.test(form.profileUrl.trim()) ? t('forms.badUrl')
      : !form.consent ? t('forms.needConsent') : ''
    run(problem, () => submitEngineerApplication({
      user_id: user?.id || null,
      name: form.name.trim(), email: form.email.trim(), country: form.country.trim(),
      qualification: form.qualification.trim(), licence: clean(form.licence),
      profile_url: clean(form.profileUrl), message: clean(form.message),
      consented_at: new Date().toISOString(),
    }))
  }

  return (
    <form className={styles.card} onSubmit={submit} noValidate>
      <p>{t('apply.intro')}</p>
      <Field label={t('forms.name')} maxLength={100} autoComplete="name" required {...bind('name')} />
      <Field label={t('forms.email')} type="email" maxLength={254} autoComplete="email" required {...bind('email')} />
      <Field label={t('forms.country')} maxLength={80} autoComplete="country-name" required {...bind('country')} />
      <Field label={t('apply.qualification')} maxLength={300} required placeholder={t('apply.qualificationHint')} {...bind('qualification')} />
      <Field label={t('apply.licence')} maxLength={200} {...bind('licence')} />
      <Field label={t('apply.profile')} type="url" maxLength={300} placeholder="https://" {...bind('profileUrl')} />
      <Field as="textarea" rows={4} label={t('apply.message')} maxLength={2000} {...bind('message')} />
      <label className={styles.check}><input type="checkbox" {...bindCheck('consent')} /><span>{t('apply.consent')}</span></label>
      {error && <div className={styles.error} role="alert">{error}</div>}
      <button type="submit" className={`btn-primary ${styles.submit}`} disabled={busy}>{busy ? t('forms.sending') : t('apply.send')}</button>
    </form>
  )
}

export default function Engineers({ user }) {
  const { t } = useTranslation()
  const location = useLocation()
  const designInputs = location.state?.designInputs
  const [tab, setTab] = useState('review')
  const [engineers, setEngineers] = useState([])
  const forms = useRef(null)

  useEffect(() => { getVerifiedEngineers().then(({ data }) => setEngineers(data)) }, [])
  // Someone who comes from a design wants the form, not the profiles.
  useEffect(() => { if (designInputs) forms.current?.scrollIntoView() }, [designInputs])
  const join = () => { setTab('apply'); forms.current?.scrollIntoView({ behavior: 'smooth' }) }

  return (
    <main>
      <PageHero photo="field" icon={Users} label={t('nav.engineers')} title={t('review.pageTitle')} text={t('review.pageText')} />
      <div className={styles.wide}>
        {engineers.length > 0 && (
          <section>
            <h2>{t('review.peopleTitle')}</h2>
            {engineers.map(person => (
              <div key={person.id} className={`${styles.card} ${styles.person}`}>
                <span className={styles.personName}>{person.name}</span>
                <span>{[person.role, person.region].filter(Boolean).join(', ')}</span>
                {person.licence_body && <span>{t('review.licensedBy', { body: person.licence_body })}</span>}
                {person.languages?.length > 0 && <span>{person.languages.join(', ')}</span>}
                {/^https?:\/\//.test(person.profile_url || '') && <a href={person.profile_url} target="_blank" rel="noopener noreferrer">{t('review.profile')}</a>}
              </div>
            ))}
          </section>
        )}
        {SHOW_DEMO && engineers.length === 0 && <DemoEngineers onJoin={join} />}

        <section ref={forms} className={styles.split} aria-labelledby="ask">
          <div>
            <h2 id="ask">{t('review.title')}</h2>
            <p className={styles.lead}>{t('review.intro')}</p>
            <ul className={styles.ticks}>{t('review.covers', { returnObjects: true }).map(item => <li key={item}><CircleCheck size={20} aria-hidden="true" /> {item}</li>)}</ul>
            {engineers.length === 0 && <div className={styles.note}>{t('review.nobodyYet')}</div>}
            <p>{t('review.notText')}</p>
          </div>
          <div>
            <div className={styles.tabs}>
              <button type="button" className={styles.tab} aria-pressed={tab === 'review'} onClick={() => setTab('review')}>{t('review.tabReview')}</button>
              <button type="button" className={styles.tab} aria-pressed={tab === 'apply'} onClick={() => setTab('apply')}>{t('review.tabApply')}</button>
            </div>
            {tab === 'review' ? <ReviewForm user={user} designInputs={designInputs} /> : <ApplyForm user={user} />}
          </div>
        </section>
      </div>
    </main>
  )
}
