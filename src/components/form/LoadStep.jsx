import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Minus, Plus } from 'lucide-react'
import { appliancesFor } from '../../data/appliances.js'
import { countryByCode } from '../../data/countries.js'
import { BUSINESS_TYPES, SHIFT_PATTERNS } from '../../data/loadTypes.js'
import { currencyOf, hasTariff, readNumber } from '../../lib/answers.js'
import { useFormat } from '../../lib/format.js'
import { parseMeterCsv } from '../../lib/meterCsv.js'
import { Choice, FieldError, NumberField } from './Fields.jsx'
import { APPLIANCE_ICONS, BUSINESS_ICONS, CONNECTION_ICONS, METHOD_ICONS, SHIFT_ICONS } from './icons.js'
import styles from './form.module.css'

const METHODS = {
  residential: { simple: ['bill', 'appliances', 'energy'], expert: ['bill', 'appliances', 'energy', 'meter'] },
  commercial: { simple: ['bill', 'appliances', 'floorArea', 'energy'], expert: ['bill', 'appliances', 'floorArea', 'energy', 'meter'] },
  industrial: { simple: ['bill', 'energy'], expert: ['bill', 'energy', 'meter'] },
}
export const methodsFor = a => METHODS[a.sector][a.mode]

/** One average, or twelve monthly values. */
function MonthlyValue({ label, hint, value, months, problem, onValue, onMonths }) {
  const { t } = useTranslation()
  const f = useFormat()
  return (
    <div>
      {months ? (
        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>{label}</legend>
          <div className={styles.months}>
            {f.months('short').map((name, i) => (
              <NumberField key={name} label={name} value={months[i]} onChange={e => onMonths(months.map((v, j) => (j === i ? e.target.value : v)))} />
            ))}
          </div>
          <FieldError problem={problem} />
        </fieldset>
      ) : <NumberField label={label} hint={hint} value={value} problem={problem} onChange={e => onValue(e.target.value)} />}
      <button type="button" className={styles.linkButton} onClick={() => onMonths(months ? null : Array(12).fill(value))}>
        {t(months ? 'form.enterOne' : 'form.enterTwelve')}
      </button>
    </div>
  )
}

/** Use on a day when everything in the list runs, in kWh. */
export const dailyKwh = list => list.reduce((sum, x) => sum + (readNumber(x.quantity) ?? 0) * (readNumber(x.watts) ?? 0) * (readNumber(x.hours) ?? 0) / 1000, 0)

/** Tap a picture to add an appliance, then say how many and for how long. */
function Appliances({ sector, list, problem, onChange }) {
  const { t } = useTranslation()
  const f = useFormat()
  const items = appliancesFor(sector)
  const name = id => t(`form.appliance.${id}`)
  const toggle = item => onChange(list.some(x => x.id === item.id)
    ? list.filter(x => x.id !== item.id)
    : [...list, { id: item.id, quantity: '1', watts: String(item.watts), hours: String(item.hoursPerDay) }])
  const set = (id, key, value) => onChange(list.map(x => (x.id === id ? { ...x, [key]: value } : x)))
  const add = (x, change) => {
    const quantity = Math.max(0, Math.round(readNumber(x.quantity) ?? 0) + change)
    if (quantity === 0) onChange(list.filter(y => y.id !== x.id))
    else set(x.id, 'quantity', String(quantity))
  }
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{t(sector === 'residential' ? 'form.whatHome' : 'form.whatWork')}</legend>
      <p className={styles.hint}>{t('form.appliancesHint')}</p>
      <div className={styles.appliances}>
        {items.map(item => {
          const chosen = list.find(x => x.id === item.id), Icon = APPLIANCE_ICONS[item.id]
          return (
            <label key={item.id} className={styles.appliance}>
              <input type="checkbox" checked={Boolean(chosen)} onChange={() => toggle(item)} />
              <Icon size={28} strokeWidth={1.6} aria-hidden="true" />
              {name(item.id)}
              {chosen && <span className={styles.count} aria-hidden="true">{chosen.quantity || 0}</span>}
            </label>
          )
        })}
      </div>
      {list.length > 0 && (
        <>
          <ul className={styles.chosen}>
            {list.map(x => (
              <li key={x.id}>
                <span className={styles.chosenName}>{name(x.id)}</span>
                <span className={styles.stepper} role="group" aria-label={`${t('form.quantity')}, ${name(x.id)}`}>
                  <button type="button" aria-label={t('form.less')} onClick={() => add(x, -1)}><Minus size={16} aria-hidden="true" /></button>
                  <input type="text" inputMode="numeric" value={x.quantity} aria-label={t('form.quantity')} onChange={e => set(x.id, 'quantity', e.target.value)} />
                  <button type="button" aria-label={t('form.more')} onClick={() => add(x, 1)}><Plus size={16} aria-hidden="true" /></button>
                </span>
                <label className={styles.slide}>
                  <span>{t('form.hours')}</span><output>{f.num(readNumber(x.hours) ?? 0, 1)}</output>
                  <input type="range" dir="ltr" min="0.5" max="24" step="0.5" value={readNumber(x.hours) ?? 1} onChange={e => set(x.id, 'hours', e.target.value)} />
                </label>
                <label className={styles.watts}><span>{t('form.watts')}</span><input type="text" inputMode="decimal" dir="ltr" value={x.watts} onChange={e => set(x.id, 'watts', e.target.value)} /></label>
              </li>
            ))}
          </ul>
          <p className={styles.total}>{t('form.usesAbout')} <strong>{f.kwh(dailyKwh(list))}</strong> {t('form.usesWhen')}</p>
          <p className={styles.hint}>{t('form.coolingHint')} {sector === 'commercial' && t('form.sevenDays')}</p>
        </>
      )}
      <FieldError problem={problem} />
    </fieldset>
  )
}

function MeterFile({ meter, problem, onLoad }) {
  const { t } = useTranslation()
  const f = useFormat()
  const id = useId()
  const [failure, setFailure] = useState(null)
  const read = async e => {
    const file = e.target.files[0]
    if (!file) return
    const { hourly, error, row } = parseMeterCsv(await file.text())
    setFailure(error ? [error, { row }] : null)
    onLoad(hourly ?? null)
  }
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{t('form.meterFile')}</label>
      <input id={id} type="file" accept=".csv,text/csv,text/plain" className={styles.control} onChange={read} />
      <p className={styles.hint}>{t('form.meterHint')}</p>
      {meter && <p className={styles.good} role="status">{t('form.meterLoaded', { kwh: f.kwh(meter.reduce((a, b) => a + b, 0)) })}</p>}
      <FieldError problem={failure ?? problem} />
    </div>
  )
}

export default function LoadStep({ answers: a, update, problems }) {
  const { t, i18n } = useTranslation()
  const currency = currencyOf(a)
  const offGrid = a.connection === 'offGrid'
  const known = hasTariff(a)
  const country = countryByCode(a.country)
  const showPrice = a.mode === 'expert' || !known || offGrid
  const priceHint = offGrid && a.loadMethod !== 'bill' ? t('form.priceOffGridHint')
    : known ? t('form.priceKnownHint', { country: i18n.language === 'ar' ? country.nameAr : country.name }) : t('form.priceNeededHint')
  return (
    <>
      <Choice label={t('form.connection')} hint={t('form.connectionHint')} value={a.connection} onChange={connection => update({ connection })}
        options={['grid', 'offGrid'].map(value => ({ value, icon: CONNECTION_ICONS[value], label: t(`form.connections.${value}`) }))} />
      {a.sector === 'commercial' && (
        <Choice label={t('form.businessType')} value={a.businessType} problem={problems.businessType} onChange={businessType => update({ businessType })}
          options={BUSINESS_TYPES.map(value => ({ value, icon: BUSINESS_ICONS[value], label: t(`form.business.${value}`) }))} />
      )}
      {a.sector === 'industrial' && (
        <Choice label={t('form.shifts')} value={a.shiftPattern} onChange={shiftPattern => update({ shiftPattern })}
          options={SHIFT_PATTERNS.map(value => ({ value, icon: SHIFT_ICONS[value], label: t(`form.shift.${value}`) }))} />
      )}
      <Choice label={t('form.knowUse')} value={a.loadMethod} onChange={loadMethod => update({ loadMethod })}
        options={methodsFor(a).map(value => ({ value, icon: METHOD_ICONS[value], label: t(`form.methods.${value}`) }))} />
      {a.loadMethod === 'bill' && (
        <MonthlyValue label={t('form.bill', { currency })} value={a.bill} months={a.monthlyBills} problem={problems.bill}
          onValue={bill => update({ bill })} onMonths={monthlyBills => update({ monthlyBills })} />
      )}
      {a.loadMethod === 'energy' && (
        <MonthlyValue label={t('form.kwh')} hint={t('form.kwhHint')} value={a.kwh} months={a.monthlyKwh} problem={problems.kwh}
          onValue={kwh => update({ kwh })} onMonths={monthlyKwh => update({ monthlyKwh })} />
      )}
      {a.loadMethod === 'appliances' && <Appliances sector={a.sector} list={a.appliances} problem={problems.appliances} onChange={appliances => update({ appliances })} />}
      {a.loadMethod === 'floorArea' && (
        <NumberField label={t('form.area')} hint={t('form.areaHint')} value={a.areaM2} problem={problems.areaM2} onChange={e => update({ areaM2: e.target.value })} />
      )}
      {a.loadMethod === 'meter' && <MeterFile meter={a.meter} problem={problems.meter} onLoad={meter => update({ meter })} />}
      {showPrice && (
        <NumberField label={t('form.price', { currency })} hint={priceHint} optional={known || (offGrid && a.loadMethod !== 'bill')} value={a.price} problem={problems.price}
          onChange={e => update({ price: e.target.value })} />
      )}
    </>
  )
}
