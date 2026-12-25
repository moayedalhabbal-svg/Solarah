import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CONTACT_EMAIL, SOCIAL_COMING_SOON, SOCIAL_LINKS } from '../config/site'
import styles from './Footer.module.css'

// Simple marks of our own, not the companies' logos.
const SHORT = { LinkedIn: 'in', Instagram: 'ig', X: 'x', TikTok: 'tt' }

const TOOL = [['/calculator', 'nav.calculator'], ['/sun-path', 'nav.sunPath'], ['/engineers', 'nav.engineers'], ['/products', 'nav.products'], ['/methodology', 'nav.methodology']]
const ABOUT = [['/updates', 'footer.updates'], ['/privacy', 'footer.privacy'], ['/terms', 'footer.terms']]

export default function Footer() {
  const { t } = useTranslation()
  const soon = [!CONTACT_EMAIL && t('footer.email'), ...SOCIAL_COMING_SOON.filter(name => !SOCIAL_LINKS.some(s => s.label === name))].filter(Boolean)
  const links = list => list.map(([path, name]) => <li key={path}><Link to={path}>{t(name)}</Link></li>)
  return (
    <footer className={styles.footer}>
      <div className={styles.columns}>
        <div>
          <p className={styles.logo}>Solar<span>ah</span></p>
          <p className={styles.tagline}>{t('footer.tagline')}</p>
        </div>
        <nav aria-labelledby="footer-tool"><h2 id="footer-tool">{t('footer.product')}</h2><ul>{links(TOOL)}</ul></nav>
        <nav aria-labelledby="footer-about">
          <h2 id="footer-about">{t('footer.company')}</h2>
          <ul>
            {links(ABOUT)}
            {CONTACT_EMAIL && <li><a href={`mailto:${CONTACT_EMAIL}`}>{t('footer.contact')}</a></li>}
            {SOCIAL_LINKS.map(s => <li key={s.label}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}
          </ul>
        </nav>
        {soon.length > 0 && (
          <div>
            <h2>{t('footer.follow')}</h2>
            <ul>{soon.map(name => <li key={name} className={styles.soon}><span className={styles.chip} aria-hidden="true">{SHORT[name] ?? '@'}</span> {t('footer.soon', { name })}</li>)}</ul>
          </div>
        )}
      </div>
      <p className={styles.rights}>{t('footer.rights', { year: new Date().getFullYear() })}</p>
    </footer>
  )
}
