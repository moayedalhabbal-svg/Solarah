import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Choice, Field } from '../components/form/Fields.jsx'
import GoalStep from '../components/form/GoalStep.jsx'
import LoadStep, { methodsFor } from '../components/form/LoadStep.jsx'
import PlacePicker from '../components/form/PlacePicker.jsx'
import RoofStep from '../components/form/RoofStep.jsx'
import { COUNTRIES } from '../data/countries.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { firstBadStep, stepProblems, STEPS } from '../lib/validateAnswers.js'
import styles from './Calculator.module.css'

function PlaceStep({ answers: a, update, problems }) {
  const { t, i18n } = useTranslation()
  const changeSector = sector => update({ sector, businessType: '', loadMethod: methodsFor({ ...a, sector }).includes(a.loadMethod) ? a.loadMethod : 'bill' })
  return (
    <>
      <Choice label={t('form.sector')} value={a.sector} onChange={changeSector}
        options={['residential', 'commercial', 'industrial'].map(value => ({ value, label: t(`form.sectors.${value}`) }))} />
      <PlacePicker place={a.place} problem={problems.place} onPick={place => update({ place, ...(place?.country && { country: place.country }) })} />
      <Field as="select" label={t('form.country')} hint={t('form.countryHint')} value={a.country} problem={problems.country} onChange={e => update({ country: e.target.value })}>
        <option value="">{t('form.choose')}</option>
        {COUNTRIES.map(c => <option key={c.code} value={c.code}>{i18n.language === 'ar' ? c.nameAr : c.name}</option>)}
      </Field>
      <Field optional label={t('form.name')} hint={t('form.nameHint')} maxLength={80} value={a.name} onChange={e => update({ name: e.target.value })} />
    </>
  )
}

const BODIES = { place: PlaceStep, use: LoadStep, roof: RoofStep, goal: GoalStep }

export default function Calculator() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { answers, update, reset } = useDesign()
  const [search, setSearch] = useSearchParams()
  const [tried, setTried] = useState(false)
  const heading = useRef(null)
  const step = STEPS.includes(search.get('step')) ? search.get('step') : 'place'
  const index = STEPS.indexOf(step)
  const Body = BODIES[step]
  const problems = tried ? stepProblems(step, answers) : {}

  // Move focus to the new step's title, so keyboard and screen-reader users start there.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    heading.current?.focus()
    window.scrollTo({ top: 0 })
  }, [step])

  const go = next => { setTried(false); setSearch(next === 'place' ? {} : { step: next }) }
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
  const changeMode = mode => update({ mode, loadMethod: methodsFor({ ...answers, mode }).includes(answers.loadMethod) ? answers.loadMethod : 'bill' })

  return (
    <main className={styles.wrap}>
      <h1 className={styles.title}>{t('form.title')}</h1>
      {index === 0 && (
        <>
          <p className={styles.intro}>{t('form.intro')}</p>
          <Choice label={t('form.modeLabel')} value={answers.mode} onChange={changeMode}
            options={[{ value: 'simple', label: t('form.modeSimple'), hint: t('form.modeSimpleHint') }, { value: 'expert', label: t('form.modeExpert'), hint: t('form.modeExpertHint') }]} />
        </>
      )}
      <ol className={styles.steps}>
        {STEPS.map((id, i) => (
          <li key={id} className={styles.step} aria-current={i === index ? 'step' : undefined} data-done={i < index}>
            {i < index ? <button type="button" onClick={() => go(id)}>{t(`form.steps.${id}`)}</button> : <span>{t(`form.steps.${id}`)}</span>}
          </li>
        ))}
      </ol>
      <form className={styles.card} onSubmit={submit} noValidate>
        <p className={styles.count}>{t('form.stepOf', { step: index + 1, total: STEPS.length })}</p>
        <h2 ref={heading} tabIndex={-1} className={styles.stepTitle}>{t(`form.steps.${step}`)}</h2>
        <Body answers={answers} update={update} problems={problems} />
        {Object.keys(problems).length > 0 && <p className={styles.fix} role="alert">{t('form.fix')}</p>}
        <div className={styles.actions}>
          {index > 0 && <button type="button" className="btn-secondary" onClick={() => go(STEPS[index - 1])}>{t('form.back')}</button>}
          <button type="submit" className="btn-primary">{t(index === STEPS.length - 1 ? 'form.calculate' : 'form.next')}</button>
        </div>
      </form>
      <button type="button" className={styles.reset} onClick={() => { reset(); go('place') }}>{t('form.startOver')}</button>
    </main>
  )
}
