import React, { lazy, Suspense, useState, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAdminCheck } from './lib/useAdminCheck'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Sunora from './components/Sunora'
import Landing from './pages/Landing'
import Calculator from './pages/Calculator'
import Engineers from './pages/Engineers'
import Products from './pages/Products'
import Auth from './pages/Auth'
import Updates from './pages/Updates'
import Legal from './pages/Legal'
import NotFound from './pages/NotFound'
import Dashboard from './pages/Dashboard'
import SunPath from './pages/SunPath'
import { DesignProvider } from './lib/DesignContext.jsx'
import { supabase, signOut } from './lib/supabase'

const SystemDesign = lazy(() => import('./pages/SystemDesign'))
const Report = lazy(() => import('./pages/Report'))
const Admin = lazy(() => import('./pages/Admin'))

// ── Auth guard: requires login, redirects to /login if not ────────────
function RequireAuth({ user, children }) {
  if (!user) return <Navigate to="/login" replace />
  return children
}

function RequireAdmin({ children }) {
  const { isAdmin, loading } = useAdminCheck()
  const [user, setUser] = useState(null)
  const [userLoading, setUserLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user || null)
      setUserLoading(false)
    })
  }, [])

  if (loading || userLoading) {
    return <Spinner />
  }

  if (!user) return <Navigate to="/login" replace state={{ returnUrl: '/admin' }} />
  if (!isAdmin) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <h1 style={{ fontSize: 24, marginBottom: 16, color: '#fff' }}>Access Denied</h1>
        <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 24 }}>You do not have permission to view this page.</p>
        <button className="btn-primary" onClick={() => window.location.href = '/'}>Return Home</button>
      </div>
    )
  }

  return children
}

function Spinner() {
  return <div className="page-spinner" role="status" aria-label="Loading"><span /></div>
}

export default function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  // True after a password reset link is opened, until a new password is chosen.
  const [recovering, setRecovering] = useState(false)
  const location = useLocation()

  useEffect(() => {
    // Check existing session
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user || null)
      setAuthLoading(false)
    })
    // Listen for auth state changes
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      const u = session?.user || null
      setUser(u)
      setAuthLoading(false)
    })
    return () => listener?.subscription?.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    await signOut()
    setUser(null)
  }

  // Show loading spinner while checking session — prevents flash of unauthenticated content
  if (authLoading) {
    return <Spinner />
  }

  // The report is a printable sheet, so it has no menus around it.
  const onPaper = location.pathname === '/report'

  return (
    <DesignProvider>
      {!onPaper && <Navbar user={user} onSignOut={handleSignOut} />}
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/"            element={<Landing />} />
          <Route path="/calculator"  element={<Calculator />} />
          <Route path="/engineers"   element={<Engineers user={user} />} />
          <Route path="/products"    element={<Products />} />
          <Route path="/login"       element={<Auth onAuth={setUser} recovering={recovering} onRecovered={() => setRecovering(false)} />} />
          <Route path="/updates"     element={<Updates />} />
          <Route path="/waitlist"    element={<Navigate to="/updates" replace />} />
          <Route path="/privacy"     element={<Legal page="privacy" />} />
          <Route path="/terms"       element={<Legal page="terms" />} />
          <Route path="*"            element={<NotFound />} />
          <Route path="/dashboard"   element={
            <RequireAuth user={user}>
              <Dashboard user={user} />
            </RequireAuth>
          } />
          <Route path="/sun-path"    element={<SunPath />} />
          <Route path="/system-design" element={<SystemDesign user={user} />} />
          <Route path="/report" element={<Report />} />
          <Route path="/admin/*" element={
            <RequireAdmin>
              <Admin user={user} />
            </RequireAdmin>
          } />
        </Routes>
      </Suspense>
      {!onPaper && <><Footer /><Sunora /></>}
    </DesignProvider>
  )
}
