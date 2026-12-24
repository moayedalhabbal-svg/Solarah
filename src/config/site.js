// One place for the public address and contact details. Change them here only.
// vite.config.js also uses SITE_URL to fill in index.html.
export const SITE_URL = 'https://solarah-five.vercel.app'

// An address the site owner really controls. While it is empty, the site shows
// no email link instead of a wrong one.
export const CONTACT_EMAIL = ''

// Add an account only after confirming it exists and belongs to Solarah, e.g.
// { url: 'https://…', label: 'LinkedIn' }
export const SOCIAL_LINKS = []

// Shown in the footer as "coming soon", without a link, until the real ones are filled in
// above. An invented address or account could belong to a stranger, who would then get
// the visitors' messages.
export const SOCIAL_COMING_SOON = ['Instagram', 'LinkedIn', 'X', 'TikTok']

export const SITE_HOST = new URL(SITE_URL).host
