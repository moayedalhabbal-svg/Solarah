import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

// English is the default. Arabic also turns the page right to left.
// Only the language in use is downloaded. A test checks that both files hold the same texts.
const STORAGE_KEY = 'solarah-lang'
const TEXTS = { en: () => import('./locales/en.json'), ar: () => import('./locales/ar.json') }
// The notes in src/data are written in English. This file holds the same notes in Arabic.
const NOTES = { ar: () => import('./locales/notes.ar.json') }

export const LANGUAGES = [{ code: 'en', name: 'English' }, { code: 'ar', name: 'العربية' }]

const saved = () => {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

async function show(lang) {
  if (!i18n.hasResourceBundle(lang, 'translation')) {
    const [texts, notes] = await Promise.all([TEXTS[lang](), NOTES[lang]?.()])
    i18n.addResourceBundle(lang, 'translation', texts.default)
    if (notes) i18n.addResourceBundle(lang, 'notes', notes.default)
  }
  await i18n.changeLanguage(lang)
  document.documentElement.lang = lang
  document.documentElement.dir = i18n.dir(lang)
}

export async function setLanguage(lang) {
  await show(lang)
  try { localStorage.setItem(STORAGE_KEY, lang) } catch { /* private mode: the choice lasts for this visit */ }
}

/** Resolves when the first language is ready to draw. */
export async function startLanguage() {
  await i18n.use(initReactI18next).init({ resources: {}, fallbackLng: false, interpolation: { escapeValue: false } })
  await show(TEXTS[saved()] ? saved() : 'en')
}

export default i18n
