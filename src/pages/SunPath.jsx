import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock, Sunrise, Sunset, SunMedium, TrendingUp } from 'lucide-react'
import { StackedColumns } from '../components/charts/Charts.jsx'
import SkyMap from '../components/charts/SkyMap.jsx'
import { Field } from '../components/form/Fields.jsx'
import PlacePicker from '../components/form/PlacePicker.jsx'
import { DataTable } from '../components/result/Parts.jsx'
import SunArc from '../components/scene/SunArc.jsx'
import PageHero from '../components/PageHero.jsx'
import styles from '../components/result/result.module.css'
import { CITIES } from '../data/cities.js'
import validation from '../data/validation.json'
import { sunPosition } from '../engine/sun.js'
import { placeFromCity } from '../lib/answers.js'
import { siteName } from '../lib/describeSite.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { directionKey } from '../lib/direction.js'
import { useFormat } from '../lib/format.js'
import { clockAt, clockTime, sunDay, zoneFromLongitude, zoneLabel } from '../lib/localDay.js'

const ZONES = Intl.supportedValuesOf?.('timeZone') ?? []
const isDate = text => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && text >= '1900-01-01' && text <= '2100-12-31'

const icon = Icon => <Icon size={18} aria-hidden="true" />
const ICONS = { sunrise: icon(Sunrise), noon: icon(SunMedium), sunset: icon(Sunset), length: icon(Clock), peak: icon(TrendingUp), now: icon(SunMedium) }

function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export default function SunPath() {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const now = useNow()
  const { answers } = useDesign()
  const [place, setPlace] = useState(() => answers.place ?? placeFromCity(CITIES[0]))
  const [zone, setZone] = useState('')
  const [typedDate, setTypedDate] = useState(null)

  const timeZone = place && (place.timeZone ?? (zone || zoneFromLongitude(place.lon)))
  const today = place && clockAt(now, timeZone).date
  const date = typedDate ?? today
  const year = isDate(date ?? '') ? date.slice(0, 4) : null

  const sky = useMemo(() => {
    if (!place || !year) return null
    return { day: sunDay(date, place, timeZone), june: sunDay(`${year}-06-21`, place, timeZone).track, december: sunDay(`${year}-12-21`, place, timeZone).track }
  }, [place, date, year, timeZone])

  const degrees = value => t('units.degrees', { value: f.num(value, 1) })
  const direction = value => t(directionKey(value))

  let result = null
  if (sky) {
    const { day } = sky
    const at = ms => clockTime(ms, timeZone)
    const live = date === today ? sunPosition(now, place.lat, place.lon) : null
    const where = siteName({ place }, t, i18n.language)
    const length = { hours: Math.floor(Math.round(day.dayLengthHours * 60) / 60), minutes: Math.round(day.dayLengthHours * 60) % 60 }
    const summary = day.state === 'normal'
      ? t('sunPath.summary', { sunrise: at(day.sunriseMs), sunset: at(day.sunsetMs), noon: at(day.noonMs), height: degrees(day.peakAltitudeDeg), direction: direction(day.noonAzimuthDeg) })
      : t(`sunPath.${day.state}`)
    const facts = [
      ['sunrise', day.sunriseMs ? at(day.sunriseMs) : f.num(NaN)], ['noon', at(day.noonMs)], ['sunset', day.sunsetMs ? at(day.sunsetMs) : f.num(NaN)],
      ['length', t('sunPath.lengthValue', length)],
      ['peak', day.peakAltitudeDeg > 0 ? degrees(day.peakAltitudeDeg) : t('sunPath.below')],
      ...(live ? [['now', live.altitudeDeg > 0 ? t('sunPath.nowValue', { height: degrees(live.altitudeDeg), direction: direction(live.azimuthDeg) }) : t('sunPath.below')]] : []),
    ]
    const rows = day.hours.filter(h => h.altitudeDeg > 0).map(h => [h.time, degrees(h.altitudeDeg), t('sunPath.azimuthValue', { degrees: degrees(h.azimuthDeg), direction: direction(h.azimuthDeg) })])
    result = (
      <>
        <h2 className={styles.heading}>{t('sunPath.heading', { place: where, date: f.date(`${date}T12:00:00`) })}</h2>
        {day.track.length > 1 && <SunArc key={`${date}${where}`} day={day} now={live} time={p => at(p.ms)} />}
        <p className={`${styles.sentence} ${styles.gap}`}>{summary}</p>
        <dl className={styles.stats}>
          {facts.map(([key, value]) => <div key={key} className={styles.stat}><dt>{ICONS[key]}{t(`sunPath.${key}`)}</dt><dd className={styles.value}>{value}</dd></div>)}
        </dl>
        <p className={styles.small}>{t(timeZone.startsWith('Etc/') ? 'sunPath.clockFixed' : 'sunPath.clock', { zone: zoneLabel(timeZone) })}</p>
        <details className={styles.fold}>
          <summary><h3>{t('sunPath.exact')}</h3></summary>
          <div>
        <SkyMap title={t('sunPath.sky')} summary={live ? t('sunPath.ringMeans') : ''} day={day} now={live}
          others={[{ label: t('sunPath.june'), color: 'var(--chart-battery)', track: sky.june }, { label: t('sunPath.december'), color: 'var(--chart-grid)', track: sky.december }]}
          table={{ head: [t('sunPath.time'), t('sunPath.height'), t('sunPath.azimuth')], rows }} />
        {day.state !== 'polarNight' && <StackedColumns title={t('sunPath.heights')} unit={t('sunPath.heightsUnit')} corner={t('sunPath.time')} format={v => f.num(v)}
          labels={day.hours.map(h => h.time)} series={[{ label: t('sunPath.height'), color: 'var(--chart-solar)', values: day.hours.map(h => Math.max(0, h.altitudeDeg)) }]} />}
          </div>
        </details>
      </>
    )
  }

  return (
    <main>
      <PageHero photo="roof" icon={SunMedium} label={t('nav.sunPath')} title={t('sunPath.title')} text={t('sunPath.intro')} />
      <div className={styles.page}>
      <div className={styles.controls}>
        <PlacePicker place={place} onPick={setPlace} forWeather={false} />
        <Field label={t('sunPath.date')} type="date" min="1900-01-01" max="2100-12-31" value={date ?? ''} onChange={e => setTypedDate(e.target.value)} />
        {place && !place.timeZone && (
          <Field as="select" label={t('sunPath.zone')} hint={t('sunPath.zoneHint')} value={timeZone} onChange={e => setZone(e.target.value)}>
            {[...new Set([zoneFromLongitude(place.lon), ...ZONES])].map(z => <option key={z} value={z}>{zoneLabel(z)}</option>)}
          </Field>
        )}
      </div>
      {result ?? <p className={styles.sentence}>{t('sunPath.incomplete')}</p>}
      <section className={styles.section}>
        <h2 className={styles.heading}>{t('sunPath.trust')}</h2>
        <p className={styles.intro}>{t('sunPath.method')}</p>
        <DataTable caption={t('sunPath.trust')} columns={[t('sunPath.compared'), t('sunPath.largest')]} rows={[
          [t('sunPath.height'), degreesFine(validation.sun.altitudeDeg, t, f)],
          [t('sunPath.riseSet'), t('sunPath.seconds', { count: validation.sun.seconds, value: f.num(validation.sun.seconds) })],
        ]} />
        <p className={styles.small}>{t('sunPath.limits')}</p>
      </section>
      </div>
    </main>
  )
}

const degreesFine = (value, t, f) => t('units.degrees', { value: f.num(value, 3) })
