import { LocateFixed, MapPin } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { searchCities } from '../../data/cities.js'
import { countryByCode } from '../../data/countries.js'
import { placeAt, placeFromCity, readNumber } from '../../lib/answers.js'
import { FieldError, NumberField } from './Fields.jsx'
import styles from './form.module.css'

const inRange = (text, limit) => { const v = readNumber(text); return v !== null && Math.abs(v) <= limit ? v : null }

/** City search, device location or typed coordinates. Calls onPick(place). */
export default function PlacePicker({ place, onPick, problem, forWeather = true }) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const arabic = i18n.language === 'ar'
  const nameOf = city => (arabic ? city.nameAr : city.name)
  const [text, setText] = useState(place ? nameOf(place) : '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [manual, setManual] = useState(Boolean(place && !place.name))
  const [coordinates, setCoordinates] = useState({ lat: place ? String(place.lat) : '', lon: place ? String(place.lon) : '' })
  const [locating, setLocating] = useState('')

  const matches = open ? searchCities(text) : []
  const pick = city => {
    setText(nameOf(city)); setOpen(false); setManual(false)
    onPick(placeFromCity(city))
  }
  const pickPoint = (lat, lon) => {
    setCoordinates({ lat: String(lat), lon: String(lon) }); setManual(true); setText('')
    onPick(placeAt(lat, lon))
  }
  const typeCoordinate = key => e => {
    const next = { ...coordinates, [key]: e.target.value }
    setCoordinates(next); setText('')
    const lat = inRange(next.lat, 90), lon = inRange(next.lon, 180)
    onPick(lat === null || lon === null ? null : placeAt(lat, lon))
  }
  const locate = () => {
    if (!navigator.geolocation) { setLocating('denied'); return }
    setLocating('busy')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setLocating(''); pickPoint(Math.round(coords.latitude * 100) / 100, Math.round(coords.longitude * 100) / 100) },
      () => setLocating('denied'), { timeout: 15000, maximumAge: 600000 },
    )
  }
  const onKeyDown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive(i => (matches.length ? (i + step + matches.length) % matches.length : 0))
    } else if (e.key === 'Enter' && matches[active]) { e.preventDefault(); pick(matches[active]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div>
      <div className={`${styles.field} ${styles.combo}`}>
        <label htmlFor={id} className={styles.label}>{t('form.city')}</label>
        <input
          id={id} className={styles.control} type="text" role="combobox" autoComplete="off" placeholder={t('form.cityPlaceholder')} value={text}
          aria-expanded={matches.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list" aria-invalid={Boolean(problem)}
          aria-activedescendant={matches[active] ? `${id}-${matches[active].id}` : undefined} aria-describedby={`${id}-hint`}
          onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown}
          onChange={e => { setText(e.target.value); setOpen(true); setActive(0); if (place) onPick(null) }}
        />
        {matches.length > 0 && (
          <ul id={`${id}-list`} role="listbox" className={styles.options} aria-label={t('form.city')}>
            {matches.map((city, i) => (
              <li key={city.id} id={`${id}-${city.id}`} role="option" aria-selected={i === active} className={styles.option}
                onMouseDown={e => { e.preventDefault(); pick(city) }} onMouseEnter={() => setActive(i)}>
                {nameOf(city)} <span className={styles.optionNote}>{countryByCode(city.country)[arabic ? 'nameAr' : 'name']}</span>
              </li>
            ))}
          </ul>
        )}
        <p id={`${id}-hint`} className={styles.hint}>{open && text && !matches.length ? t('form.noCity') : t('form.cityHint')}</p>
      </div>
      <div className={styles.inline}>
        <button type="button" className={styles.small} onClick={locate} disabled={locating === 'busy'}>
          <LocateFixed size={16} aria-hidden="true" /> {t(locating === 'busy' ? 'form.locating' : 'form.useLocation')}
        </button>
        <button type="button" className={styles.small} aria-expanded={manual} onClick={() => setManual(m => !m)}>
          <MapPin size={16} aria-hidden="true" /> {t('form.useCoordinates')}
        </button>
      </div>
      {locating === 'denied' && <p className={styles.error} role="status">{t('form.locationDenied')}</p>}
      {manual && (
        <>
          <div className={styles.pair}>
            <NumberField label={t('form.latitude')} value={coordinates.lat} onChange={typeCoordinate('lat')} placeholder="30.05" />
            <NumberField label={t('form.longitude')} value={coordinates.lon} onChange={typeCoordinate('lon')} placeholder="31.25" />
          </div>
          <p className={styles.hint}>{t('form.coordinatesHint')} {forWeather && t('form.coordinatesPrivacy')}</p>
        </>
      )}
      <FieldError problem={problem} />
    </div>
  )
}
