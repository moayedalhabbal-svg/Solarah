import { useTranslation } from 'react-i18next'
import { CONTACT_EMAIL } from '../config/site'
import styles from '../styles/page.module.css'

// page is 'privacy' or 'terms'
export default function Legal({ page }) {
  const { t } = useTranslation()
  return (
    <main className={styles.wrap}>
      <h1>{t(`legal.${page}.title`)}</h1>
      <p>{t('legal.updated')}</p>
      <div className={styles.note}>{t('legal.draft')}</div>
      {t(`legal.${page}.sections`, { returnObjects: true }).map(section => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          {section.text && <p>{section.text}</p>}
          {section.items && <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>}
        </section>
      ))}
      <h2>{t('legal.contactTitle')}</h2>
      {CONTACT_EMAIL
        ? <p><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
        : <p>{t('legal.noContact')}</p>}
    </main>
  )
}
