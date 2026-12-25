import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/cairo'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import App, { preload } from './App'
import AppErrorBoundary from './components/AppErrorBoundary'
import { startLanguage } from './i18n'
import './styles/global.css'

// After a new release, an open tab can ask for a page file that no longer exists. Reload once to get the new one.
window.addEventListener('vite:preloadError', event => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('solarah-reloaded')) < 60000) return
    sessionStorage.setItem('solarah-reloaded', String(Date.now()))
  } catch { return }
  event.preventDefault()
  window.location.reload()
})

preload(window.location.pathname)
startLanguage().then(() => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
))
