import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../components/result/Parts.jsx'
import { YearChart } from '../components/result/Energy.jsx'
import Summary from '../components/result/Summary.jsx'
import example from '../data/example.json'
import validation from '../data/validation.json'
import { useFormat } from '../lib/format.js'
import result from '../components/result/result.module.css'
import styles from './Landing.module.css'

const FROM = ['weather', 'tariff', 'gear', 'cost']

/** Lowest and highest difference from another tool, over the cities that have one. */
const spread = key => {
  const all = validation.yield.flatMap(city => city[key]?.diff ?? [])
  return [Math.min(...all), Math.max(...all)]
}

export default function Landing() {
  const { t } = useTranslation()
  const f = useFormat()
  const l = (key, values) => t(`landing.${key}`, values)
  const list = key => <ul className={styles.list}>{t(`landing.${key}`, { returnObjects: true }).map(item => <li key={item}>{item}</li>)}</ul>
  const between = key => {
    const [low, high] = spread(key)
    return l('range', { low: f.change(low), high: f.change(high) })
  }
  const { design } = example
  const { sun } = validation
  const checks = [
    ['sun', l('check.sunIs', { degrees: Math.hypot(sun.altitudeDeg, sun.azimuthDeg).toFixed(3), seconds: sun.seconds })],
    ['yield', between('sameWeather')],
    ['weather', between('pvwatts')],
    ['bill', l('check.billIs')],
  ]
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{l('title')}</h1>
      <p className={styles.intro}>{l('intro')}</p>
      <div className={styles.actions}>
        <Link className="btn-primary" to="/calculator">{l('start')}</Link>
        <Link className="btn-secondary" to="/methodology">{l('method')}</Link>
        <span className={styles.free}>{l('free')}</span>
      </div>

      <section className={styles.example} aria-labelledby="example">
        <h2 id="example">{l('exampleTitle', { bill: f.money(example.bill, design.finance.currency) })}</h2>
        <Summary design={design} />
        <YearChart design={design} />
        <p className={result.small}>{l('exampleNote', { version: design.engineVersion, date: f.date(design.date) })}</p>
        <p><Link className={styles.more} to={example.link}>{l('exampleOpen')}</Link></p>
      </section>

      <section className={result.section} aria-labelledby="get">
        <h2 id="get" className={result.heading}>{l('getTitle')}</h2>
        {list('get')}
      </section>

      <section className={result.section} aria-labelledby="check">
        <h2 id="check" className={result.heading}>{l('checkTitle')}</h2>
        <p className={result.intro}>{l('checkIntro')}</p>
        <DataTable caption={l('checkTitle')} columns={t('landing.checkHead', { returnObjects: true })} rows={checks.map(([id, value]) => [l(`check.${id}`), l(`check.${id}With`), value])} />
        <p className={styles.after}>{l('checkNote')}</p>
        <p><Link className={styles.more} to="/methodology#checked">{l('checkMore')}</Link></p>
      </section>

      <section className={result.section} aria-labelledby="from">
        <h2 id="from" className={result.heading}>{l('fromTitle')}</h2>
        <dl className={styles.from}>
          {FROM.map(id => <div key={id}><dt>{l(`from.${id}`)}</dt><dd>{l(`from.${id}Is`, { count: example.tariffCountries })}</dd></div>)}
        </dl>
      </section>

      <section className={result.section} aria-labelledby="limits">
        <h2 id="limits" className={result.heading}>{l('limitTitle')}</h2>
        {list('limits')}
      </section>

      <div className={styles.actions}>
        <Link className="btn-primary" to="/calculator">{l('start')}</Link>
        <Link className={styles.more} to="/updates">{l('updates')}</Link>
      </div>
    </main>
  )
}
