import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { APPLIANCES } from '../../data/appliances.js'
import { countryByCode } from '../../data/countries.js'
import { BUSINESS_TYPES, SHIFT_PATTERNS } from '../../data/loadTypes.js'
import { currencyOf, hasTariff } from '../../lib/answers.js'
import { useFormat } from '../../lib/format.js'
import { parseMeterCsv } from '../../lib/meterCsv.js'
import { Choice, Field, FieldError, NumberField } from './Fields.jsx'
import styles from './form.module.css'

const METHODS = {
  residential: { simple: ['bill', 'energy', 'appliances'], expert: ['bill', 'energy', 'appliances', 'meter'] },
  commercial: { simple: ['bill', 'energy', 'floorArea'], expert: ['bill', 'energy', 'floorArea', 'meter'] },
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

function Appliances({ list, problem, onChange }) {
  const { t } = useTranslation()
  const toggle = item => onChange(list.some(x => x.id === item.id)
    ? list.filter(x => x.id !== item.id)
    : [...list, { id: item.id, quantity: '1', watts: String(item.watts), hours: String(item.hoursPerDay) }])
  const set = (id, key) => e => onChange(list.map(x => (x.id === id ? { ...x, [key]: e.target.value } : x)))
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{t('form.methods.appliances')}</legend>
      <p className={styles.hint}>{t('form.appliancesHint')} {t('form.coolingHint')}</p>
      {APPLIANCES.map(item => {
        const chosen = list.find(x => x.id === item.id)
        return (
          <div key={item.id} className={styles.appliance}>
            <label className={styles.check}>
              <input type="checkbox" checked={Boolean(chosen)} onChange={() => toggle(item)} /> {t(`form.appliance.${item.id}`)}
            </label>
            {chosen && (
              <div className={styles.triple}>
                <NumberField label={t('form.quantity')} value={chosen.quantity} onChange={set(item.id, 'quantity')} />
                <NumberField label={t('form.watts')} value={chosen.watts} onChange={set(item.id, 'watts')} />
                <NumberField label={t('form.hours')} value={chosen.hours} onChange={set(item.id, 'hours')} />
              </div>
            )}
          </div>
        )
      })}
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
        options={['grid', 'offGrid'].map(value => ({ value, label: t(`form.connections.${value}`) }))} />
      {a.sector === 'commercial' && (
        <Field as="select" label={t('form.businessType')} value={a.businessType} problem={problems.businessType} onChange={e => update({ businessType: e.target.value })}>
          <option value="">{t('form.choose')}</option>
          {BUSINESS_TYPES.map(id => <option key={id} value={id}>{t(`form.business.${id}`)}</option>)}
        </Field>
      )}
      {a.sector === 'industrial' && (
        <Choice label={t('form.shifts')} value={a.shiftPattern} onChange={shiftPattern => update({ shiftPattern })}
          options={SHIFT_PATTERNS.map(value => ({ value, label: t(`form.shift.${value}`) }))} />
      )}
      <Choice label={t('form.knowUse')} value={a.loadMethod} onChange={loadMethod => update({ loadMethod })}
        options={methodsFor(a).map(value => ({ value, label: t(`form.methods.${value}`) }))} />
      {a.loadMethod === 'bill' && (
        <MonthlyValue label={t('form.bill', { currency })} value={a.bill} months={a.monthlyBills} problem={problems.bill}
          onValue={bill => update({ bill })} onMonths={monthlyBills => update({ monthlyBills })} />
      )}
      {a.loadMethod === 'energy' && (
        <MonthlyValue label={t('form.kwh')} hint={t('form.kwhHint')} value={a.kwh} months={a.monthlyKwh} problem={problems.kwh}
          onValue={kwh => update({ kwh })} onMonths={monthlyKwh => update({ monthlyKwh })} />
      )}
      {a.loadMethod === 'appliances' && <Appliances list={a.appliances} problem={problems.appliances} onChange={appliances => update({ appliances })} />}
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
