import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CONTACT_EMAIL, SOCIAL_LINKS } from '../config/site'
import styles from './Footer.module.css'

export default function Footer() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  return (
    <footer className={styles.footer}>
      <div className={styles.top}>
        <div className={styles.brandCol}>
          <div className={styles.logo}>Solar<span>ah</span></div>
          <p className={styles.tagline}>{t('footer.tagline')}</p>
        </div>

        <div className={styles.linkCol}>
          <div className={styles.colTitle}>{t('footer.product')}</div>
          <button onClick={() => navigate('/calculator')}>{t('nav.calculator')}</button>
          <button onClick={() => navigate('/engineers')}>{t('nav.engineers')}</button>
          <button onClick={() => navigate('/products')}>{t('nav.products')}</button>
        </div>

        <div className={styles.linkCol}>
          <div className={styles.colTitle}>{t('footer.company')}</div>
          <button onClick={() => navigate('/updates')}>{t('footer.updates')}</button>
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>{t('footer.contact')}</a>}
        </div>

        {SOCIAL_LINKS.length > 0 && (
          <div className={styles.linkCol}>
            <div className={styles.colTitle}>{t('footer.follow')}</div>
            {SOCIAL_LINKS.map(s => (
              <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer"><i className={`ti ${s.icon}`} aria-hidden="true" /> {s.label}</a>
            ))}
          </div>
        )}
      </div>

      <div className={styles.bottom}>
        <span>© {new Date().getFullYear()} Solarah. {t('footer.rights')}</span>
        <span className={styles.bottomLinks}>
          <Link to="/privacy">{t('footer.privacy')}</Link>
          <Link to="/terms">{t('footer.terms')}</Link>
        </span>
      </div>
    </footer>
  )
}
