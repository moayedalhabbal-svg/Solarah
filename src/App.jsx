import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { DesignProvider } from './lib/DesignContext.jsx'
import { useAdminCheck } from './lib/useAdminCheck'
import page from './styles/page.module.css'

// Every page is its own file, downloaded when it is opened.
const PAGES = {
  '/': () => import('./pages/Landing'),
  '/calculator': () => import('./pages/Calculator'),
  '/system-design': () => import('./pages/SystemDesign'),
  '/report': () => import('./pages/Report'),
  '/sun-path': () => import('./pages/SunPath'),
  '/methodology': () => import('./pages/Methodology'),
  '/engineers': () => import('./pages/Engineers'),
  '/products': () => import('./pages/Products'),
  '/login': () => import('./pages/Auth'),
  '/updates': () => import('./pages/Updates'),
  '/privacy': () => import('./pages/Legal'),
  '/dashboard': () => import('./pages/Dashboard'),
  '/admin': () => import('./pages/Admin'),
}
/** Starts downloading the first page while the language file is still on its way. */
export const preload = path => { PAGES[path]?.().catch(() => {}) }

const [Landing, Calculator, SystemDesign, Report, SunPath, Methodology, Engineers, Products, Auth, Updates, Legal, Dashboard, Admin] = Object.values(PAGES).map(load => lazy(load))
const NotFound = lazy(() => import('./pages/NotFound'))
const Sunora = lazy(() => import('./components/Sunora'))

const TITLES = {
  '/calculator': 'nav.calculator', '/system-design': 'result.title', '/sun-path': 'nav.sunPath', '/methodology': 'nav.methodology', '/engineers': 'nav.engineers',
  '/products': 'nav.products', '/login': 'nav.signIn', '/updates': 'footer.updates', '/privacy': 'footer.privacy', '/terms': 'footer.terms', '/dashboard': 'nav.dashboard',
}

function Spinner() {
  const { t } = useTranslation()
  return <div className="page-spinner" role="status" aria-label={t('app.loading')}><span /></div>
}

function RequireAuth({ user, children }) {
  if (user === undefined) return <Spinner />
  return user ? children : <Navigate to="/login" replace />
}

function RequireAdmin({ user, children }) {
  const { t } = useTranslation()
  const { isAdmin, loading } = useAdminCheck(user)
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ returnUrl: '/admin' }} />
  if (isAdmin) return children
  return (
    <main className={page.wrap}>
      <h1>{t('app.deniedTitle')}</h1>
      <p>{t('app.deniedText')}</p>
      <p><Link to="/">{t('nav.home')}</Link></p>
    </main>
  )
}

/** undefined while unknown, null when signed out. The page is drawn without waiting for the answer. */
function useSession() {
  const [user, setUser] = useState(undefined)
  // True after a password reset link is opened, until a new password is chosen.
  const [recovering, setRecovering] = useState(false)
  useEffect(() => {
    let stop, gone = false
    import('./lib/supabase').then(({ supabase }) => {
      if (gone) return
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') setRecovering(true)
        setUser(session?.user ?? null)
      })
      stop = () => data.subscription.unsubscribe()
    }).catch(() => setUser(null))
    return () => { gone = true; stop?.() }
  }, [])
  return { user, setUser, recovering, setRecovering }
}

/** A new page starts at its top, has its own title, and is announced to screen readers. */
function useNewPage(pathname) {
  const { t } = useTranslation()
  const content = useRef(null)
  const shown = useRef(pathname)
  useEffect(() => {
    if (pathname !== '/report') document.title = TITLES[pathname] ? `${t(TITLES[pathname])} | ${t('app.brand')}` : t('app.title')
  }, [pathname, t])
  useEffect(() => {
    const before = shown.current
    shown.current = pathname
    if (before === pathname || pathname.startsWith('/admin/')) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    content.current?.focus({ preventScroll: true })
  }, [pathname])
  return content
}

export default function App() {
  const { t } = useTranslation()
  const { user, setUser, recovering, setRecovering } = useSession()
  const { pathname } = useLocation()
  const content = useNewPage(pathname)

  const handleSignOut = async () => {
    const { signOut } = await import('./lib/supabase')
    await signOut()
    setUser(null)
  }

  // The report is a printable sheet, so it has no menus around it.
  const onPaper = pathname === '/report'

  return (
    <DesignProvider>
      {!onPaper && <a className="skip" href="#content">{t('app.skip')}</a>}
      {!onPaper && <Navbar user={user} onSignOut={handleSignOut} />}
      <div id="content" ref={content} tabIndex={-1} className="content">
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/calculator" element={<Calculator />} />
            <Route path="/system-design" element={<SystemDesign user={user} />} />
            <Route path="/report" element={<Report />} />
            <Route path="/sun-path" element={<SunPath />} />
            <Route path="/methodology" element={<Methodology />} />
            <Route path="/engineers" element={<Engineers user={user} />} />
            <Route path="/products" element={<Products />} />
            <Route path="/login" element={<Auth onAuth={setUser} recovering={recovering} onRecovered={() => setRecovering(false)} />} />
            <Route path="/updates" element={<Updates />} />
            <Route path="/waitlist" element={<Navigate to="/updates" replace />} />
            <Route path="/privacy" element={<Legal page="privacy" />} />
            <Route path="/terms" element={<Legal page="terms" />} />
            <Route path="/dashboard" element={<RequireAuth user={user}><Dashboard user={user} /></RequireAuth>} />
            <Route path="/admin/*" element={<RequireAdmin user={user}><Admin /></RequireAdmin>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
      {!onPaper && <><Footer /><Suspense fallback={null}><Sunora /></Suspense></>}
    </DesignProvider>
  )
}
