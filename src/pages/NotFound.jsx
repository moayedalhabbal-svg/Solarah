import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import styles from '../styles/page.module.css'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <main className={styles.wrap}>
      <h1>{t('notFound.title')}</h1>
      <p className={styles.lead}>{t('notFound.text')}</p>
      <p><Link to="/">{t('nav.home')}</Link> · <Link to="/calculator">{t('nav.calculator')}</Link></p>
    </main>
  )
}
