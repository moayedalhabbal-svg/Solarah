import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight, LayoutDashboard, Plus } from 'lucide-react'
import { DemoInAccount } from '../components/Demo.jsx'
import PageHero from '../components/PageHero.jsx'
import { SHOW_DEMO } from '../data/demo.js'
import { useFormat } from '../lib/format.js'
import { readReport } from '../lib/reports.js'
import { getUserReports } from '../lib/supabase'
import styles from '../components/result/result.module.css'

export default function Dashboard({ user }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const [state, setState] = useState({ status: 'loading', reports: [] })

  useEffect(() => {
    getUserReports(user.id).then(({ data, error }) => setState({ status: error ? 'failed' : 'ready', reports: (data ?? []).map(readReport) }))
  }, [user.id])

  const { status, reports } = state
  const d = key => t(`dash.${key}`)
  const place = r => (i18n.language === 'ar' && r.answers?.place?.nameAr) || r.city || r.country || d('noPlace')
  const facts = r => [
    ['size', f.panels(r.panelCount)], ['battery', r.batteryKwh ? f.kwh(r.batteryKwh) : t('result.options.noBattery')], ['cost', f.money(r.cost, r.costCurrency)],
    ['saving', f.money(r.saving, r.savingCurrency)], ['payback', r.paybackYears === null && !r.answers ? '–' : f.years(r.paybackYears)],
  ]
  return (
    <main>
      <PageHero photo="sunset" icon={LayoutDashboard} label={t('nav.dashboard')} title={t('dash.hello', { name: user.user_metadata?.full_name || user.email })} text={d('intro')}>
        <p className={styles.action}><Link className="btn-primary" to="/calculator"><Plus size={16} aria-hidden="true" /> {d('new')}</Link></p>
      </PageHero>
      <div className={styles.page}>
        <h2 className={styles.heading}>{d('title')}</h2>
        {status === 'loading' && <p role="status" className={styles.verdict}>{d('loading')}</p>}
        {status === 'failed' && <div role="alert"><h3>{d('failed')}</h3><p className={styles.verdict}>{d('failedText')}</p></div>}
        {status === 'ready' && reports.length === 0 && <><h3>{d('none')}</h3><p className={styles.verdict}>{d('noneText')}</p></>}
        {reports.length > 0 && (
          <div className={`${styles.cards} ${styles.section}`}>
            {reports.map(r => (
              <article key={r.id} className={styles.card}>
                <h3>{t('dash.row', { kwp: f.kwp(r.pvPowerKw), place: place(r) })}</h3>
                <dl>{facts(r).map(([id, value]) => <div key={id}><dt>{d(id)}</dt><dd>{value}</dd></div>)}<div><dt>{d('date')}</dt><dd>{f.date(r.createdAt)}</dd></div></dl>
                <p className={styles.sheet}>{r.answers ? <Link to="/system-design" state={{ answers: r.answers, kind: 'saved' }}>{d('open')} <ArrowUpRight size={14} aria-hidden="true" className="flip" /></Link> : <span className={styles.muted}>{d('old')}</span>}</p>
              </article>
            ))}
          </div>
        )}
        {reports.length > 0 && <p className={styles.small}>{d('note')}</p>}
        {SHOW_DEMO && <DemoInAccount />}
      </div>
    </main>
  )
}
