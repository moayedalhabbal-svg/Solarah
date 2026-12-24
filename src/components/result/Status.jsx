import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import styles from './result.module.css'

/** What a results page shows while there is no design: loading, nothing yet, or a problem. */
export default function Status({ problem, status, errors, retry }) {
  const { t } = useTranslation()
  const toForm = label => <Link className="btn-primary" to="/calculator">{t(label)}</Link>
  const view = problem === 'none' ? { title: 'result.none', text: t('result.noneText'), action: toForm('result.start') }
    : problem === 'badLink' ? { title: 'result.cannot', text: t('result.badLink'), action: toForm('result.start') }
      : problem ? { title: 'result.unfinished', text: t('result.unfinishedText'), action: toForm('result.continueForm') }
        : status === 'invalid' ? { title: 'result.cannot', text: errors.map(e => t(`errors.${e}`)).join(' '), action: toForm('result.edit') }
          : status === 'error' ? { title: 'result.cannot', text: t('errors.calculation'), action: <button type="button" className="btn-primary" onClick={retry}>{t('result.retry')}</button> }
            : null
  if (!view) return <main className={styles.page}><p className={styles.waiting} role="status"><span className={styles.spinner} aria-hidden="true" /> {t('result.loading')}</p></main>
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t(view.title)}</h1>
      <p className={styles.verdict}>{view.text}</p>
      {view.action}
    </main>
  )
}
