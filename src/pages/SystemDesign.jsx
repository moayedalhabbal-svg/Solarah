import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CircleAlert, FileText, Link as LinkIcon, Pencil, Save, UserCheck } from 'lucide-react'
import Assumptions from '../components/result/Assumptions.jsx'
import Checks from '../components/result/Checks.jsx'
import Details from '../components/result/Details.jsx'
import Energy from '../components/result/Energy.jsx'
import Money from '../components/result/Money.jsx'
import NextSteps from '../components/result/NextSteps.jsx'
import Options from '../components/result/Options.jsx'
import Status from '../components/result/Status.jsx'
import Summary from '../components/result/Summary.jsx'
import TryPanel from '../components/result/TryPanel.jsx'
import { encodeAnswers, forSharing } from '../lib/answers.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { siteName } from '../lib/describeSite.js'
import { saveReport } from '../lib/supabase'
import { useViewedDesign } from '../lib/useViewedDesign.js'
import styles from '../components/result/result.module.css'

const PARTS = ['options', 'energy', 'checks', 'assumptions', 'money', 'details', 'next']

function Actions({ kind, answers, design, user }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { replace } = useDesign()
  const [copied, setCopied] = useState(null)
  const [saving, setSaving] = useState('idle')
  // A changed design is a new one, so neither the old link nor the old save counts.
  useEffect(() => { setCopied(null); setSaving('idle') }, [answers])
  const opened = kind !== 'own'

  const path = () => `/system-design?d=${encodeAnswers(answers)}`
  const share = async () => {
    const link = window.location.origin + path()
    const ok = await navigator.clipboard?.writeText(link).then(() => true, () => false)
    setCopied({ ok: Boolean(ok), link })
  }
  const save = async () => {
    setSaving('busy')
    const { error } = await saveReport(user.id, design, answers).catch(e => ({ error: e }))
    setSaving(error ? 'failed' : 'done')
  }
  return (
    <div className={styles.actions}>
      <div className={styles.buttons}>
        {opened ? (
          <button type="button" className={styles.button} title={t('result.useSharedHint')} onClick={() => { replace(answers); navigate('/calculator') }}><Pencil size={16} aria-hidden="true" /> {t('result.useShared')}</button>
        ) : <Link className={styles.button} to="/calculator"><Pencil size={16} aria-hidden="true" /> {t('result.edit')}</Link>}
        <Link className={styles.button} to="/report" state={opened ? { answers, kind } : undefined}><FileText size={16} aria-hidden="true" /> {t('result.report')}</Link>
        <button type="button" className={styles.button} onClick={share}><LinkIcon size={16} aria-hidden="true" /> {t('result.share')}</button>
        {user ? (
          <button type="button" className={styles.button} onClick={save} disabled={saving === 'busy' || saving === 'done'}><Save size={16} aria-hidden="true" /> {t(`result.${{ idle: 'save', failed: 'save', busy: 'saving', done: 'saved' }[saving]}`)}</button>
        ) : <Link className={styles.button} to="/login" state={{ returnUrl: opened ? path() : '/system-design' }}><Save size={16} aria-hidden="true" /> {t('result.signIn')}</Link>}
        <Link className={styles.button} to="/engineers" state={{ designInputs: forSharing(answers) }}><UserCheck size={16} aria-hidden="true" /> {t('result.review')}</Link>
      </div>
      <div role="status">
        {copied?.ok && <p className={styles.small}>{t('result.shared')}. {answers.loadMethod === 'meter' && t('result.shareMeter')}</p>}
        {copied && !copied.ok && <label className={styles.small}>{t('result.shareFailed')} <input className={styles.link} readOnly dir="ltr" value={copied.link} aria-label={t('result.linkField')} onFocus={e => e.target.select()} /></label>}
        {saving === 'failed' && <p className={styles.alert}>{t('result.saveFailed')}</p>}
      </div>
    </div>
  )
}

export default function SystemDesign({ user }) {
  const { t, i18n } = useTranslation()
  const view = useViewedDesign()
  const { kind, answers, update, status, design, errors } = view
  if (!design) return <Status {...view} />

  const failed = status === 'invalid' ? errors.map(e => t(`errors.${e}`)).join(' ') : status === 'error' ? t('errors.calculation') : null
  const count = wanted => design.checks.filter(c => c.status === wanted).length
  const [bad, look] = [count('fail'), count('warn')]
  return (
    <main className={styles.page} aria-busy={status === 'loading'}>
      <p className={styles.where}>{t('result.at', { place: siteName(answers, t, i18n.language), sector: t(`form.sectors.${design.site.sector}`) })}</p>
      <h1 className={styles.title}>{answers.name ? t('result.titleNamed', { name: answers.name }) : t('result.title')}</h1>
      {kind !== 'own' && <p className={styles.banner}>{t(kind === 'shared' ? 'result.sharedNote' : 'result.savedNote')}</p>}
      <Summary design={design} />
      {bad + look > 0 && (
        <p><a href="#checks" className={styles.attention} data-status={bad ? 'fail' : 'warn'}><CircleAlert size={18} aria-hidden="true" /> {bad ? t('result.problem', { count: bad }) : t('result.attention', { count: look })}</a></p>
      )}
      <Actions kind={kind} answers={answers} design={design} user={user} />
      <p className={styles.small}>{t('result.preliminary')}</p>
      <nav className={styles.contents} aria-label={t('result.contents')}>
        {PARTS.map(id => <a key={id} href={`#${id}`}>{t(id === 'next' ? 'next.title' : `result.${id}.title`)}</a>)}
      </nav>
      <Options design={design} />
      <Energy design={design} />
      <Checks design={design} />
      <Assumptions design={design}><TryPanel answers={answers} update={update} failed={failed} /></Assumptions>
      <Money design={design} />
      <Details design={design} name={answers.name} />
      <NextSteps design={design} />
      {status === 'loading' && <p className={styles.updating} role="status">{t('result.updating')}</p>}
    </main>
  )
}
