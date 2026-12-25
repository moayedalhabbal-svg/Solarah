import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Cable, CircleAlert, ClipboardCheck, Coins, FileText, HardHat, LayoutGrid, Link as LinkIcon, MapPin, Pencil, Save, SunMedium, UserCheck } from 'lucide-react'
import { TabPanel, Tabs } from '../components/Tabs.jsx'
import Assumptions from '../components/result/Assumptions.jsx'
import Checks from '../components/result/Checks.jsx'
import Connections from '../components/result/Connections.jsx'
import Details from '../components/result/Details.jsx'
import Energy from '../components/result/Energy.jsx'
import Money from '../components/result/Money.jsx'
import NextSteps from '../components/result/NextSteps.jsx'
import Options from '../components/result/Options.jsx'
import { Section } from '../components/result/Parts.jsx'
import Status from '../components/result/Status.jsx'
import Summary from '../components/result/Summary.jsx'
import TryPanel from '../components/result/TryPanel.jsx'
import LiveDay from '../components/scene/LiveDay.jsx'
import { encodeAnswers, forSharing } from '../lib/answers.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { siteName } from '../lib/describeSite.js'
import { useFormat } from '../lib/format.js'
import { saveReport } from '../lib/supabase'
import { useViewedDesign } from '../lib/useViewedDesign.js'
import styles from '../components/result/result.module.css'

const TABS = [['options', LayoutGrid], ['connect', Cable], ['energy', SunMedium], ['money', Coins], ['install', HardHat], ['checks', ClipboardCheck]]
// A link such as #details opens the tab that holds that part.
const TAB_OF = { options: 'options', connections: 'connect', details: 'connect', energy: 'energy', money: 'money', next: 'install', checks: 'checks', assumptions: 'checks' }
const DAYS = [6, 0]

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
        ) : <Link className={styles.button} to="/calculator?step=place"><Pencil size={16} aria-hidden="true" /> {t('result.edit')}</Link>}
        <Link className="btn-primary" to="/report" state={opened ? { answers, kind } : undefined}><FileText size={16} aria-hidden="true" /> {t('result.report')}</Link>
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

/** Two calculated days of this design, one in July and one in January. */
function TwoDays({ design }) {
  const { t } = useTranslation()
  const f = useFormat()
  const [month, setMonth] = useState(DAYS[0])
  const names = f.months('long')
  return (
    <div>
      <div className={styles.switch} role="group" aria-label={t('result.energy.month')}>
        {DAYS.map(m => <button key={m} type="button" aria-pressed={m === month} onClick={() => setMonth(m)}>{t('result.averageDay', { month: names[m] })}</button>)}
      </div>
      <LiveDay day={design.energy.typicalDays[month]} building={design.site.sector} roof={design.array.surface} battery={Boolean(design.battery)} grid={design.systemType !== 'offGrid'} />
    </div>
  )
}

export default function SystemDesign({ user }) {
  const { t, i18n } = useTranslation()
  const { hash } = useLocation()
  const view = useViewedDesign()
  const { kind, answers, update, status, design, errors } = view
  const [tab, setTab] = useState('options')
  const part = hash.slice(1), shown = Boolean(design)
  useEffect(() => {
    if (!shown || !TAB_OF[part]) return
    setTab(TAB_OF[part])
    requestAnimationFrame(() => document.getElementById(part)?.scrollIntoView())
  }, [part, shown])
  if (!design) return <Status {...view} />

  const failed = status === 'invalid' ? errors.map(e => t(`errors.${e}`)).join(' ') : status === 'error' ? t('errors.calculation') : null
  const count = wanted => design.checks.filter(c => c.status === wanted).length
  const [bad, look] = [count('fail'), count('warn')]
  const panel = (id, children) => <TabPanel id={id} active={tab}>{children}</TabPanel>
  return (
    <main className={styles.page} aria-busy={status === 'loading'}>
      <p className="pill"><MapPin size={14} aria-hidden="true" /> {t('result.at', { place: siteName(answers, t, i18n.language), sector: t(`form.sectors.${design.site.sector}`) })}</p>
      <h1 className={styles.title}>{answers.name ? t('result.titleNamed', { name: answers.name }) : t('result.title')}</h1>
      {kind !== 'own' && <p className={styles.banner}>{t(kind === 'shared' ? 'result.sharedNote' : 'result.savedNote')}</p>}
      <div className={styles.top}>
        <div><Summary design={design} /></div>
        <TwoDays design={design} />
      </div>
      <Actions kind={kind} answers={answers} design={design} user={user} />
      <p className={styles.small}>
        {t('result.preliminary')}{' '}
        {bad + look > 0 && <a href="#checks" className={styles.attention} data-status={bad ? 'fail' : 'warn'} onClick={() => setTab('checks')}><CircleAlert size={18} aria-hidden="true" /> {bad ? t('result.problem', { count: bad }) : t('result.attention', { count: look })}</a>}
      </p>

      <Tabs label={t('result.contents')} active={tab} onPick={setTab} tabs={TABS.map(([id, icon]) => ({ id, icon, label: t(`result.tabs.${id}`) }))} />
      {panel('options', <Options design={design} />)}
      {panel('connect', <><Connections design={design} /><Details design={design} name={answers.name} /></>)}
      {panel('energy', <Energy design={design} />)}
      {panel('money', <><Section id="try" title={t('result.assumptions.tryTitle')} intro={t('result.assumptions.tryHint')}><TryPanel answers={answers} update={update} failed={failed} /></Section><Money design={design} /></>)}
      {panel('install', <NextSteps design={design} />)}
      {panel('checks', <><Checks design={design} /><Assumptions design={design} /></>)}
      {status === 'loading' && <p className={styles.updating} role="status">{t('result.updating')}</p>}
    </main>
  )
}
