import { useTranslation } from 'react-i18next'
import { Languages } from 'lucide-react'
import { LANGUAGES, setLanguage } from '../i18n'

/** One button that names the other language in that language. */
export default function LanguageSwitcher({ className }) {
  const { i18n } = useTranslation()
  const other = LANGUAGES.find(l => l.code !== i18n.language) ?? LANGUAGES[0]
  return (
    <button type="button" className={className} lang={other.code} onClick={() => setLanguage(other.code)}>
      <Languages size={16} aria-hidden="true" /> {other.name}
    </button>
  )
}
