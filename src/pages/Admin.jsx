import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Activity, FileText, Inbox, LayoutDashboard, Mail, MousePointerClick, Send, Settings, UserCheck, Users } from 'lucide-react'
import AdminOverview from './admin/AdminOverview'
import AdminUsers from './admin/AdminUsers'
import AdminEngineers from './admin/AdminEngineers'
import AdminReports from './admin/AdminReports'
import AdminReviews from './admin/AdminReviews'
import AdminWaitlist from './admin/AdminWaitlist'
import AdminProductClicks from './admin/AdminProductClicks'
import AdminEmails from './admin/AdminEmails'
import AdminHealth from './admin/AdminHealth'
import AdminSettings from './admin/AdminSettings'
import styles from './Admin.module.css'

const PAGES = [
  { path: '', label: 'Overview', Icon: LayoutDashboard, Page: AdminOverview },
  { path: 'users', label: 'Users', Icon: Users, Page: AdminUsers },
  { path: 'engineers', label: 'Engineers', Icon: UserCheck, Page: AdminEngineers },
  { path: 'reports', label: 'Reports', Icon: FileText, Page: AdminReports },
  { path: 'reviews', label: 'Review requests', Icon: Inbox, Page: AdminReviews },
  { path: 'waitlist', label: 'Update subscribers', Icon: Mail, Page: AdminWaitlist },
  { path: 'products', label: 'Product links', Icon: MousePointerClick, Page: AdminProductClicks },
  { path: 'emails', label: 'Emails', Icon: Send, Page: AdminEmails },
  { path: 'health', label: 'System health', Icon: Activity, Page: AdminHealth },
  { path: 'settings', label: 'Settings', Icon: Settings, Page: AdminSettings },
]

export default function Admin() {
  const { pathname } = useLocation()
  const here = pathname.replace(/^\/admin\/?/, '')
  const current = PAGES.find(p => p.path === here) ?? PAGES[0]
  return (
    <div className={styles.shell} lang="en" dir="ltr">
      <nav className={styles.side} aria-label="Admin">
        <ul>{PAGES.map(({ path, label, Icon }) => <li key={path}><NavLink to={path ? `/admin/${path}` : '/admin'} end={path === ''}><Icon size={18} aria-hidden="true" /> {label}</NavLink></li>)}</ul>
      </nav>
      <main className={styles.main}>
        <h1>{current.label}</h1>
        <Routes>{PAGES.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}</Routes>
      </main>
    </div>
  )
}
