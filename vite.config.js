import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { SITE_URL } from './src/config/site.js'

// Fills %SITE_URL% in index.html so the address is written in one place only.
const siteUrl = { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE_URL%', SITE_URL) }

export default defineConfig({
  plugins: [react(), siteUrl],
})
