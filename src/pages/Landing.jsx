import { Link } from 'react-router-dom'
import { Trans, useTranslation } from 'react-i18next'
import { ArrowUpRight, Cable, FileText, House, Languages, Mail, MapPin, PiggyBank, ShoppingCart, SunMedium, Users, Zap } from 'lucide-react'
import Photo from '../components/Photo.jsx'
import LiveDay from '../components/scene/LiveDay.jsx'
import example from '../data/example.json'
import validation from '../data/validation.json'
import { useFormat } from '../lib/format.js'
import styles from './Landing.module.css'

const STATS = ['steps', 'online', 'free', 'global']
const STEPS = [['needs', House], ['size', Zap], ['report', FileText], ['review', Users]]
const FEATURES = [['place', MapPin], ['products', ShoppingCart], ['savings', PiggyBank], ['report', FileText], ['wiring', Cable], ['language', Languages]]

/** Largest difference from another tool, over the cities that have one. */
const spread = key => {
  const all = validation.yield.flatMap(city => city[key]?.diff ?? [])
  return [Math.min(...all), Math.max(...all)]
}

export default function Landing() {
  const { t } = useTranslation()
  const f = useFormat()
  const l = (key, values) => t(`landing.${key}`, values)
  const { design } = example
  const { finance: m } = design
  const { sun } = validation
  const [low, high] = spread('sameWeather')
  const checks = [
    ['sun', l('check.degrees', { degrees: Math.hypot(sun.altitudeDeg, sun.azimuthDeg).toFixed(3) })],
    ['yield', l('range', { low: f.change(low, 0), high: f.change(high, 0) })],
    ['bill', l('check.billIs')],
  ]
  const headline = key => <Trans t={t} i18nKey={`landing.${key}`} components={{ em: <em />, br: <br /> }} />
  return (
    <main>
      <section className={styles.hero}>
        <Photo name="roof" className={styles.photo} eager />
        <div className={styles.heroShade} />
        <div className={styles.heroText}>
          <p className="pill"><Zap size={14} aria-hidden="true" /> {l('badge')}</p>
          <h1 className={styles.title}>{headline('title')}</h1>
          <p className={styles.intro}>{l('intro')}</p>
          <div className={styles.buttons}>
            <Link className={`btn-primary ${styles.big}`} to="/calculator"><SunMedium size={18} aria-hidden="true" /> {l('start')}</Link>
            <Link className={`btn-secondary ${styles.big}`} to="/engineers"><Users size={18} aria-hidden="true" /> {l('engineers')}</Link>
          </div>
        </div>
      </section>

      <dl className={styles.stats}>
        {STATS.map(id => <div key={id}><dt>{l(`stats.${id}Is`)}</dt><dd>{l(`stats.${id}`)}</dd></div>)}
      </dl>

      <section className={styles.section} aria-labelledby="how">
        <h2 id="how" className={styles.heading}>{headline('howTitle')}</h2>
        <p className={styles.sub}>{l('howText')}</p>
        <ol className={styles.steps}>
          {STEPS.map(([id, Icon]) => (
            <li key={id} className={styles.step}>
              <span className={styles.icon}><Icon size={22} aria-hidden="true" /></span>
              <h3>{l(`how.${id}`)}</h3>
              <p>{l(`how.${id}Text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="day">
        <h2 id="day" className={styles.heading}>{headline('dayTitle')}</h2>
        <p className={styles.sub}>{l('dayText')}</p>
        <div className={styles.day}>
          <LiveDay day={design.energy.typicalDays[5]} building="residential" roof="pitched" battery={false} grid note={l('dayNote')} />
          <div className={styles.example}>
            <p className={styles.exampleTitle}>{l('exampleTitle', { bill: f.money(example.bill, m.currency) })}</p>
            <dl>
              <div><dt>{t('result.stat.cost')}</dt><dd>{f.money(m.capex, m.currency)}</dd></div>
              <div><dt>{t('result.stat.saving')}</dt><dd>{f.money(m.annualSaving, m.currency)}</dd></div>
              <div><dt>{t('result.stat.payback')}</dt><dd>{f.years(m.simplePaybackYears)}</dd></div>
            </dl>
            <p className={styles.small}>{l('exampleRange', { low: f.years(design.range.high.simplePaybackYears), high: f.years(design.range.low.simplePaybackYears) })}</p>
            <Link className={`btn-secondary ${styles.open}`} to={example.link}>{l('exampleOpen')} <ArrowUpRight size={16} aria-hidden="true" className="flip" /></Link>
          </div>
        </div>
      </section>

      <div className={styles.quote}>
        <Photo name="leaves" className={styles.photo} />
        <p>{l('quote')}</p>
      </div>

      <section className={styles.section} aria-labelledby="get">
        <h2 id="get" className={styles.heading}>{headline('getTitle')}</h2>
        <p className={styles.sub}>{l('getText')}</p>
        <ul className={styles.features}>
          {FEATURES.map(([id, Icon]) => (
            <li key={id} className={styles.feature}>
              <Icon size={22} aria-hidden="true" />
              <div><h3>{l(`get.${id}`)}</h3><p>{l(`get.${id}Text`)}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.trust} aria-labelledby="check">
        <Photo name="field" className={styles.photo} />
        <div className={styles.trustShade} />
        <div className={styles.trustText}>
          <h2 id="check" className={styles.heading}>{headline('checkTitle')}</h2>
          <p className={styles.sub}>{l('checkText')}</p>
          <dl className={styles.proof}>
            {checks.map(([id, value]) => <div key={id}><dt>{l(`check.${id}`)}</dt><dd>{value}</dd></div>)}
          </dl>
          <p className={styles.small}>{l('checkNote')} <Link to="/methodology">{l('method')}</Link></p>
        </div>
      </section>

      <section className={styles.last} aria-labelledby="last">
        <Photo name="sunset" className={styles.photo} />
        <div className={styles.lastShade} />
        <div className={styles.lastText}>
          <h2 id="last" className={styles.heading}>{headline('lastTitle')}</h2>
          <p className={styles.sub}>{l('lastText')}</p>
          <div className={styles.buttons}>
            <Link className={`btn-primary ${styles.big}`} to="/calculator"><SunMedium size={18} aria-hidden="true" /> {l('start')}</Link>
            <Link className={`btn-secondary ${styles.big}`} to="/updates"><Mail size={18} aria-hidden="true" /> {l('updates')}</Link>
          </div>
        </div>
      </section>
    </main>
  )
}
