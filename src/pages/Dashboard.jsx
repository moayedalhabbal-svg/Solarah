import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { DataTable } from '../components/result/Parts.jsx'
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
  const rows = reports.map(r => [
    t('dash.row', { kwp: f.kwp(r.pvPowerKw), place: (i18n.language === 'ar' && r.answers?.place?.nameAr) || r.city || r.country || d('noPlace') }), f.date(r.createdAt), f.num(r.panelCount), r.batteryKwh ? f.kwh(r.batteryKwh) : '–',
    f.money(r.cost, r.costCurrency), f.money(r.saving, r.savingCurrency), r.paybackYears === null && !r.answers ? '–' : f.years(r.paybackYears),
    r.answers ? <Link to="/system-design" state={{ answers: r.answers, kind: 'saved' }}>{d('open')}</Link> : <span className={styles.muted}>{d('old')}</span>,
  ])
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{d('title')}</h1>
      <p className={styles.small}>{t('dash.hello', { name: user.user_metadata?.full_name || user.email })}</p>
      <p className={styles.action}><Link className="btn-primary" to="/calculator"><Plus size={16} aria-hidden="true" /> {d('new')}</Link></p>
      {status === 'loading' && <p role="status" className={styles.verdict}>{d('loading')}</p>}
      {status === 'failed' && <div role="alert"><h2 className={styles.heading}>{d('failed')}</h2><p className={styles.verdict}>{d('failedText')}</p></div>}
      {status === 'ready' && reports.length === 0 && <><h2 className={styles.heading}>{d('none')}</h2><p className={styles.verdict}>{d('noneText')}</p></>}
      {reports.length > 0 && (
        <>
          <p className={styles.small}>{d('note')}</p>
          <DataTable caption={d('title')} columns={[d('design'), d('date'), d('size'), d('battery'), d('cost'), d('saving'), d('payback'), d('again')]} rows={rows} />
        </>
      )}
    </main>
  )
}
