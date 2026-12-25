import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BookOpen, Calculator, Menu, ShoppingCart, SunMedium, Users, X } from 'lucide-react'
import { useAdminCheck } from '../lib/useAdminCheck'
import LanguageSwitcher from './LanguageSwitcher'
import styles from './Navbar.module.css'

const PAGES = [['/calculator', 'calculator', Calculator], ['/sun-path', 'sunPath', SunMedium], ['/engineers', 'engineers', Users], ['/products', 'products', ShoppingCart], ['/methodology', 'methodology', BookOpen]]

export default function Navbar({ user, onSignOut }) {
  const { isAdmin } = useAdminCheck(user)
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const link = ([path, name, Icon]) => <NavLink key={path} to={path} className={styles.link} onClick={close}>{Icon && <Icon size={16} aria-hidden="true" />} {t(`nav.${name}`)}</NavLink>
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link to="/" className={styles.logo} onClick={close} aria-label={`Solarah, ${t('nav.home')}`}>Solar<span>ah</span></Link>
        <button ref={toggle} type="button" className={styles.toggle} aria-expanded={open} aria-controls="menu" aria-label={t(open ? 'nav.closeMenu' : 'nav.openMenu')} onClick={() => setOpen(o => !o)}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav id="menu" className={styles.menu} data-open={open} aria-label={t('nav.menu')}>
          <div className={styles.links}>{PAGES.map(link)}</div>
          {/* Until the sign-in check answers, the space is kept but nothing is shown. */}
          <div className={styles.account} data-waiting={user === undefined || undefined}>
            <LanguageSwitcher className={styles.link} />
            {user ? (
              <>
                {isAdmin && link(['/admin', 'admin'])}
                {link(['/dashboard', 'dashboard'])}
                <button type="button" className={styles.link} onClick={() => { close(); onSignOut() }}>{t('nav.signOut')}</button>
              </>
            ) : link(['/login', 'signIn'])}
            <Link to="/calculator" className={`btn-primary ${styles.start}`} onClick={close}>{t('nav.start')}</Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
