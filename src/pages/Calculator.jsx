import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, CircuitBoard, Sparkles, SunMedium } from 'lucide-react'
import { Choice, Field } from '../components/form/Fields.jsx'
import GoalStep from '../components/form/GoalStep.jsx'
import { SECTOR_ICONS } from '../components/form/icons.js'
import LoadStep, { dailyKwh, methodsFor } from '../components/form/LoadStep.jsx'
import PlacePicker from '../components/form/PlacePicker.jsx'
import RoofStep from '../components/form/RoofStep.jsx'
import SystemScene from '../components/scene/SystemScene.jsx'
import { appliancesFor } from '../data/appliances.js'
import { COUNTRIES } from '../data/countries.js'
import { siteName } from '../lib/describeSite.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { useFormat } from '../lib/format.js'
import { firstBadStep, stepProblems, STEPS } from '../lib/validateAnswers.js'
import styles from './Calculator.module.css'

const MODES = [['expert', CircuitBoard], ['simple', SunMedium]]

/** The first screen: how much do you know about solar? */
function ModeScreen({ onPick }) {
  const { t } = useTranslation()
  return (
    <main className={styles.modes}>
      <h1 className={styles.modeTitle}>{t('form.modeTitle')}</h1>
      <p className={styles.modeIntro}>{t('form.modeIntro')}</p>
      <div className={styles.modeCards}>
        {MODES.map(([mode, Icon]) => (
          <button key={mode} type="button" className={styles.modeCard} data-mode={mode} onClick={() => onPick(mode)}>
            <span className={styles.modeIcon}><Icon size={34} strokeWidth={1.6} aria-hidden="true" /></span>
            <span className={styles.modeName}>{t(`form.modes.${mode}`)}</span>
            <span className={styles.modeText}>{t(`form.modes.${mode}Text`)}</span>
            <span className={styles.modeGo}>{t(`form.modes.${mode}Go`)} <ArrowRight size={16} aria-hidden="true" className="flip" /></span>
          </button>
        ))}
      </div>
      <p className={styles.modeNote}>{t('form.modeNote')}</p>
    </main>
  )
}

function PlaceStep({ answers: a, update, problems }) {
  const { t, i18n } = useTranslation()
  const changeSector = sector => update({
    sector, businessType: '', loadMethod: methodsFor({ ...a, sector }).includes(a.loadMethod) ? a.loadMethod : 'bill',
    appliances: a.appliances.filter(x => appliancesFor(sector).some(y => y.id === x.id)),
  })
  // A city from our list already says which country it is in, so beginners are not asked again.
  const askCountry = a.mode === 'expert' || (a.place && !a.place.country)
  return (
    <>
      <Choice label={t('form.sector')} value={a.sector} onChange={changeSector}
        options={['residential', 'commercial', 'industrial'].map(value => ({ value, icon: SECTOR_ICONS[value], label: t(`form.sectors.${value}`), hint: t(`form.sectorHints.${value}`) }))} />
      <PlacePicker place={a.place} problem={problems.place} onPick={place => update({ place, ...(place?.country && { country: place.country }) })} />
      {askCountry && (
        <Field as="select" label={t('form.country')} hint={t('form.countryHint')} value={a.country} problem={problems.country} onChange={e => update({ country: e.target.value })}>
          <option value="">{t('form.choose')}</option>
          {COUNTRIES.map(c => <option key={c.code} value={c.code}>{i18n.language === 'ar' ? c.nameAr : c.name}</option>)}
        </Field>
      )}
      <Field optional label={t('form.name')} hint={t('form.nameHint')} maxLength={80} value={a.name} onChange={e => update({ name: e.target.value })} />
    </>
  )
}

const BODIES = { place: PlaceStep, use: LoadStep, roof: RoofStep, goal: GoalStep }

/** The answers so far as a picture that grows with every step. */
function Preview({ answers: a, index }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const offGrid = a.connection === 'offGrid'
  const facts = [
    a.place && siteName(a, t, i18n.language),
    index > 0 && a.loadMethod === 'appliances' && a.appliances.length > 0 && t('form.perDay', { kwh: f.kwh(dailyKwh(a.appliances)) }),
    index > 1 && t(`form.roofs.${a.roofType}`),
    index > 2 && t(offGrid ? 'form.connections.offGridShort' : `form.goals.${a.goal}`),
  ].filter(Boolean)
  const panels = index > 1
  return (
    <aside className={styles.preview} aria-label={t('form.preview')}>
      <SystemScene building={a.sector} roof={panels || a.sector !== 'residential' ? a.roofType : 'pitched'} panels={panels} grid={!offGrid} battery={index > 2 && (offGrid || a.goal === 'backup' || (a.mode === 'expert' && a.battery === 'yes'))}
        hour={[8, 9.5, 11, 12.5][index]} flow={{ solar: panels, home: index > 0, imported: !offGrid && index > 0 && !panels }} />
      <div className={styles.facts}>
        <p>{t(`form.sectors.${a.sector}`)}</p>
        <ul>{facts.map(x => <li key={x}>{x}</li>)}</ul>
      </div>
    </aside>
  )
}

export default function Calculator() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { answers, update, reset } = useDesign()
  const [search, setSearch] = useSearchParams()
  const [tried, setTried] = useState(false)
  const heading = useRef(null)
  const step = STEPS.includes(search.get('step')) ? search.get('step') : null
  const index = STEPS.indexOf(step)
  const problems = tried && step ? stepProblems(step, answers) : {}

  // Move focus to the new step's title, so keyboard and screen-reader users start there.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    heading.current?.focus()
    window.scrollTo({ top: 0 })
  }, [step])

  const go = next => { setTried(false); setSearch(next ? { step: next } : {}) }
  const pickMode = mode => {
    update({ mode, loadMethod: methodsFor({ ...answers, mode }).includes(answers.loadMethod) ? answers.loadMethod : 'bill' })
    go('place')
  }
  if (!step) return <ModeScreen onPick={pickMode} />

  const submit = e => {
    e.preventDefault()
    if (Object.keys(stepProblems(step, answers)).length) {
      setTried(true)
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    if (index < STEPS.length - 1) { go(STEPS[index + 1]); return }
    const unfinished = firstBadStep(answers)
    if (unfinished) { go(unfinished); setTried(true); return }
    navigate('/system-design')
  }
  const Body = BODIES[step]
  const last = index === STEPS.length - 1

  return (
    <main className={styles.wrap}>
      <div className={styles.top}>
        <h1 className={styles.title}>{t('form.title')}</h1>
        <p>{t(`form.modes.${answers.mode}`)} <button type="button" onClick={() => go(null)}>{t('form.changeMode')}</button></p>
      </div>
      <ol className={styles.steps}>
        {STEPS.map((id, i) => (
          <li key={id} className={styles.step} aria-current={i === index ? 'step' : undefined} data-done={i < index}>
            {i < index ? <button type="button" onClick={() => go(id)}>{t(`form.steps.${id}`)}</button> : <span>{t(`form.steps.${id}`)}</span>}
          </li>
        ))}
      </ol>
      <div className={styles.columns}>
        <form className={styles.card} onSubmit={submit} noValidate>
          <h2 ref={heading} tabIndex={-1} className={styles.stepTitle}>{t(`form.stepTitles.${step}`)}</h2>
          <Body answers={answers} update={update} problems={problems} />
          {Object.keys(problems).length > 0 && <p className={styles.fix} role="alert">{t('form.fix')}</p>}
          <div className={styles.actions}>
            <button type="button" className="btn-secondary" onClick={() => go(STEPS[index - 1] ?? null)}><ArrowLeft size={16} aria-hidden="true" className="flip" /> {t('form.back')}</button>
            <button type="submit" className="btn-primary">{last && <Sparkles size={16} aria-hidden="true" />} {t(last ? 'form.calculate' : 'form.next')} {!last && <ArrowRight size={16} aria-hidden="true" className="flip" />}</button>
          </div>
        </form>
        <Preview answers={answers} index={index} />
      </div>
      <button type="button" className={styles.reset} onClick={() => { reset(); go(null) }}>{t('form.startOver')}</button>
    </main>
  )
}
