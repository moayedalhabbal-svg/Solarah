import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Printer } from 'lucide-react'
import Assumptions from '../components/result/Assumptions.jsx'
import Checks from '../components/result/Checks.jsx'
import Details from '../components/result/Details.jsx'
import Energy from '../components/result/Energy.jsx'
import Money from '../components/result/Money.jsx'
import NextSteps from '../components/result/NextSteps.jsx'
import Options from '../components/result/Options.jsx'
import Status from '../components/result/Status.jsx'
import Summary from '../components/result/Summary.jsx'
import { NASA_CREDIT } from '../data/nasaPower.js'
import { siteName } from '../lib/describeSite.js'
import { useFormat } from '../lib/format.js'
import { useViewedDesign } from '../lib/useViewedDesign.js'
import result from '../components/result/result.module.css'
import styles from './Report.module.css'

/** The design on white paper. The browser's own "Save as PDF" turns it into a file. */
export default function Report() {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const navigate = useNavigate()
  const { key, search } = useLocation()
  const view = useViewedDesign()
  const { answers, design } = view
  const place = answers && siteName(answers, t, i18n.language)

  // Browsers use the page title as the file name.
  useEffect(() => {
    const before = document.title
    document.title = [t('app.brand'), answers?.name || place].filter(Boolean).join(' - ')
    return () => { document.title = before }
  }, [answers?.name, place, t])

  // Opened straight from a link there is no page to go back to, so "back" leads to the design.
  if (!design) return <Status {...view} />
  const fields = [
    ['project', answers.name], ['place', t('result.at', { place, sector: t(`form.sectors.${design.site.sector}`) })],
    ['system', t(`result.type.${design.systemType}`)], ['detail', t(answers.mode === 'expert' ? 'form.modeExpert' : 'form.modeSimple')],
    ['date', f.date(design.date)], ['version', design.engineVersion],
  ]
  return (
    <div className={styles.sheet}>
      <div className={styles.bar}>
        <button type="button" className={result.button} onClick={() => (key === 'default' ? navigate(`/system-design${search}`) : navigate(-1))}><ArrowLeft size={16} aria-hidden="true" className="flip" /> {t('result.reportBack')}</button>
        <button type="button" className="btn-primary" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> {t('result.reportPrint')}</button>
        <p>{t('result.reportHow')}</p>
      </div>
      <main className={styles.body}>
        <p className={styles.brand}>{t('app.brand')}</p>
        <h1 className={result.title}>{t('result.reportTitle')}</h1>
        <dl className={styles.fields}>
          {fields.filter(([, v]) => v).map(([id, value]) => <div key={id}><dt>{t(`result.reportFields.${id}`)}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className={result.banner}><strong>{t('result.preliminary')}</strong> {t('result.limits')}</p>
        <Summary design={design} />
        <Options design={design} print />
        <Energy design={design} print />
        <Checks design={design} print />
        <Money design={design} print />
        <Details design={design} name={answers.name} print />
        <NextSteps design={design} print />
        <Assumptions design={design} />
        <p className={result.small} lang="en" dir="ltr">{NASA_CREDIT}</p>
      </main>
    </div>
  )
}
