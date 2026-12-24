import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataTable, Section } from '../components/result/Parts.jsx'
import Source from '../components/result/Source.jsx'
import { BATTERY, FINANCE, LOSSES, OPTICS, THERMAL } from '../data/assumptions.js'
import { CABLE_RULES, DC_CABLES } from '../data/cables.js'
import { CITIES } from '../data/cities.js'
import { COST_ASSUMPTIONS } from '../data/costs.js'
import { SOURCES } from '../data/sources.js'
import validation from '../data/validation.json'
import { ENGINE_VERSION } from '../engine/version.js'
import { useFormat } from '../lib/format.js'
import result from '../components/result/result.module.css'
import styles from './Methodology.module.css'

// Formulas are the same in every language. The code beside each one is in src/engine.
const FORMULAS = {
  sun: [
    'G = DNI·cos θ + DHI·A·cos θ / cos z + DHI·(1 − A)·(1 + cos β) / 2 + GHI·ρ·(1 − cos β) / 2',
    'A = DNI / (1361 × (1 + 0.033·cos(2π·day / 365)))',
    'IAM = 1 − b₀·(1 / cos θ − 1)',
    'T cell = T air + G × 0.9 × (1 − η) / U',
    'P = G·IAM / 1000 × (1 + γ·(T cell − 25)) × (1 − loss₁) × (1 − loss₂) × …',
  ],
  flow: ['solar to load = min(load, DC·η, inverter power)', 'charge = min(spare DC, battery power, free capacity / √η battery)', 'to grid = min(spare DC·η, spare inverter power)'],
  strings: ['Voc cold = N × Voc × (1 + β·(T record low − 25)) ≤ min(inverter max, panel max)', 'Vmp hot = N × Vmp × (1 + γ·(T cell max − 25)) ≥ inverter min', 'strings × Isc × 1.25 ≤ input limit'],
  cables: ['DC, single-phase: ΔV = 2 × L × I × r', 'three-phase: ΔV = √3 × L × I × r', 'table current × temperature factor ≥ breaker ≥ 1.25 × I', 'string fuses only if (n − 1) × 1.25 × Isc > panel limit'],
  money: ['NPV = −price + Σ (saving − upkeep − replacements) / (1 + d)^year', 'LCOE = Σ costs / (1 + d)^year ÷ Σ kWh / (1 + d)^year', 'payback = first year when the running total stays above zero'],
}

const share = (id, record) => ({ id, record, digits: 1, unit: 'percent' })
const plain = (id, record) => ({ id, record, unit: 'num' })
const CONSTANTS = {
  sun: [plain('method.rows.albedo', OPTICS.albedo), plain('method.rows.b0', OPTICS.ashraeB0), plain('method.rows.uOpen', THERMAL.open), plain('method.rows.uRoof', THERMAL.roof)],
  losses: Object.entries(LOSSES).map(([name, record]) => share(`result.energy.loss.${name}`, record)),
  cables: [
    plain('method.rows.margin', CABLE_RULES.currentMargin), plain('method.rows.fuse', CABLE_RULES.stringFuse), plain('method.rows.hotRoof', DC_CABLES.hotRoofFactor),
    share('method.rows.dcDrop', CABLE_RULES.maxDcDrop), share('method.rows.acDrop', CABLE_RULES.maxAcDrop), share('method.rows.batteryDrop', CABLE_RULES.maxBatteryDrop),
  ],
  money: [
    plain('assume.years', FINANCE.years), share('assume.discount', FINANCE.realDiscountRate), share('assume.escalation', FINANCE.realTariffEscalation), share('assume.degradation', FINANCE.degradation),
    plain('assume.inverterLife', COST_ASSUMPTIONS.inverterLifeYears), share('assume.inverterShare', COST_ASSUMPTIONS.inverterReplacementShare), plain('method.rows.batteryAge', BATTERY.calendarLifeYears),
  ],
}
const PARTS = ['sun', 'losses', 'load', 'flow', 'choice', 'strings', 'cables', 'money', 'carbon', 'range', 'checked', 'open', 'sources']

function Checked() {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const diff = test => (test ? f.change(test.diff) : t('method.checked.none'))
  const name = id => { const city = CITIES.find(c => c.id === id); return i18n.language === 'ar' ? city.nameAr : city.name }
  return (
    <>
      <DataTable caption={t('method.checked.caption')} columns={t('method.checked.head', { returnObjects: true })}
        rows={validation.yield.map(c => [name(c.city), f.num(c.sameWeather.ours), diff(c.sameWeather), diff(c.pvwatts), diff(c.atlas)])} />
      <p className={result.small}>{t('method.checked.note')}</p>
    </>
  )
}

const AllSources = () => <ul className={styles.sources}>{Object.keys(SOURCES).map(id => <li key={id}><Source record={{ source: id }} /></li>)}</ul>

export default function Methodology() {
  const { t } = useTranslation()
  const f = useFormat()
  const { hash } = useLocation()
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [hash])
  const { sun } = validation
  const values = { degrees: Math.hypot(sun.altitudeDeg, sun.azimuthDeg).toFixed(3), seconds: sun.seconds }
  const items = key => { const found = t(`method.${key}`, { returnObjects: true, defaultValue: [], ...values }); return Array.isArray(found) ? found : [] }
  const constants = list => (
    <DataTable columns={[t('method.constant'), t('result.assumptions.value'), t('result.assumptions.source'), t('result.assumptions.confidence')]}
      rows={list.map(({ id, record, unit, digits = 2 }) => [t(id), f[unit](record.value, digits), <Source key="s" record={record} />, t(`result.assumptions.levels.${record.confidence}`)])} />
  )
  return (
    <main className={result.page}>
      <h1 className={result.title}>{t('method.title')}</h1>
      <p className={result.intro}>{t('method.intro', { version: ENGINE_VERSION })}</p>
      <p className={result.banner}>{t('method.status')}</p>
      <nav className={result.contents} aria-label={t('method.contents')}>
        {PARTS.map(id => <a key={id} href={`#${id}`}>{t(`method.${id}.title`)}</a>)}
      </nav>
      {PARTS.map(id => (
        <Section key={id} id={id} title={t(`method.${id}.title`)}>
          <div className={styles.text}>{(id === 'open' ? [] : items(`${id}.text`)).map(p => <p key={p}>{p}</p>)}</div>
          {id === 'open' && <ul className={styles.text}>{items('open.list').map(x => <li key={x}>{x}</li>)}</ul>}
          {FORMULAS[id] && <div className={styles.formulas} dir="ltr" lang="en">{FORMULAS[id].map(x => <code key={x}>{x}</code>)}</div>}
          {CONSTANTS[id] && constants(CONSTANTS[id])}
          {id === 'checked' && <Checked />}
          {id === 'sources' && <AllSources />}
        </Section>
      ))}
    </main>
  )
}
