import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CalendarCheck, CalendarDays, Heart, LayoutGrid, Languages, MapPin, Plus } from 'lucide-react'
import { DEMO_ENGINEERS, DEMO_KINDS, DEMO_PRODUCTS, DEMO_TIMES } from '../data/demo.js'
import { useDemo } from '../lib/demoStore.js'
import { useFormat } from '../lib/format.js'
import Photo from './Photo.jsx'
import styles from './Demo.module.css'

export const DemoBadge = () => <span className={styles.badge}>{useTranslation().t('demo.badge')}</span>

/** A drawn face with a hard hat. No photo of a real person is shown as an invented one. */
function Portrait({ look }) {
  return (
    <svg viewBox="0 0 240 150" className={styles.portrait} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="240" height="150" fill={look.back} /><circle cx="196" cy="34" r="46" fill="#fff" opacity="0.08" /><circle cx="36" cy="128" r="60" fill="#fff" opacity="0.06" />
      {look.hair && <path d="M88 72c-6 40-4 60 2 78h60c6-18 8-38 2-78Z" fill={look.hair} />}
      {look.scarf && <path d="M84 74c-4 34-2 56 6 76h60c8-20 10-42 6-76Z" fill={look.scarf} />}
      <path d="M60 150c4-26 26-34 60-34s56 8 60 34Z" fill={look.shirt} /><rect x="108" y="96" width="24" height="28" rx="10" fill={look.skin} />
      <ellipse cx="120" cy="78" rx="27" ry="31" fill={look.skin} />
      <path d="M84 64c0-24 16-38 36-38s36 14 36 38Z" fill={look.hat} /><rect x="78" y="60" width="84" height="8" rx="4" fill={look.hat} /><path d="M114 26h12v36h-12Z" fill="#000" opacity="0.12" />
      <path d="M109 82v4M131 82v4" stroke="#2A1A14" strokeWidth="4" strokeLinecap="round" /><path d="M111 96q9 7 18 0" stroke="#2A1A14" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** The next days that can be booked. Saturdays are left out. */
function nextDays(count = 6) {
  const days = []
  for (let ahead = 1; days.length < count; ahead++) {
    const day = new Date()
    day.setDate(day.getDate() + ahead)
    if (day.getDay() !== 6) days.push(day)
  }
  return days
}

function Booking({ person, onBook, onClose }) {
  const { t, i18n } = useTranslation()
  const [day, setDay] = useState(0), [time, setTime] = useState(DEMO_TIMES[1])
  const days = nextDays()
  const box = useRef(null)
  useEffect(() => { box.current?.focus() }, [])
  const show = (date, options) => new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', options).format(date)
  return (
    <section ref={box} tabIndex={-1} className={styles.booking} aria-labelledby="booking">
      <h3 id="booking">{t('demo.bookWith', { name: person.name })} <DemoBadge /></h3>
      <p>{t('demo.bookNote')}</p>
      <div className={styles.days} role="group" aria-label={t('demo.pickDay')}>
        {days.map((date, i) => <button key={i} type="button" aria-pressed={i === day} onClick={() => setDay(i)}><span>{show(date, { weekday: 'short' })}</span><strong>{show(date, { day: 'numeric' })}</strong><span>{show(date, { month: 'short' })}</span></button>)}
      </div>
      <div className={styles.times} role="group" aria-label={t('demo.pickTime')}>
        {DEMO_TIMES.map(x => <button key={x} type="button" aria-pressed={x === time} onClick={() => setTime(x)}>{x}</button>)}
      </div>
      <div className={styles.bookingEnd}>
        <button type="button" className="btn-primary" onClick={() => onBook({ engineer: person.id, date: days[day].toISOString(), time })}><CalendarCheck size={18} aria-hidden="true" /> {t('demo.tryBooking')}</button>
        <button type="button" className="btn-secondary" onClick={onClose}>{t('demo.close')}</button>
      </div>
    </section>
  )
}

/** Shows how a booked call will look. It says plainly that nobody was asked. */
export function DemoBookingCard({ booking, onCancel }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language === 'ar' ? 'ar' : 'en'
  const person = DEMO_ENGINEERS.find(e => e.id === booking.engineer)
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(booking.date))
  return (
    <div className={styles.booked} role="status">
      <CalendarDays size={26} aria-hidden="true" />
      <div>
        <p className={styles.bookedTitle}>{t('demo.callWith', { name: person.name[lang] })} <DemoBadge /></p>
        <p>{date}, {booking.time}</p>
        <p className={styles.quiet}>{t('demo.bookedNote')}</p>
      </div>
      <button type="button" className="btn-secondary" onClick={onCancel}>{t('demo.remove')}</button>
    </div>
  )
}

/** Invented profiles with a calendar to try. Nothing is sent. */
export function DemoEngineers({ onJoin }) {
  const { t, i18n } = useTranslation()
  const [demo, change] = useDemo()
  const [open, setOpen] = useState(null)
  const lang = i18n.language.startsWith('ar') ? 'ar' : 'en'
  const words = (list, key) => list.map(x => t(`demo.${key}.${x}`))
  const chosen = DEMO_ENGINEERS.find(e => e.id === open)
  return (
    <>
      <p className={styles.notice}>{t('demo.engineersNote')}</p>
      {demo.booking && <DemoBookingCard booking={demo.booking} onCancel={() => change({ booking: null })} />}
      {chosen && <Booking key={chosen.id} person={{ ...chosen, name: chosen.name[lang] }} onClose={() => setOpen(null)} onBook={booking => { change({ booking }); setOpen(null) }} />}
      <ul className={styles.grid}>
        {DEMO_ENGINEERS.map(person => (
          <li key={person.id} className={styles.card}>
            <Portrait look={person.look} />
            <DemoBadge />
            <div className={styles.body}>
              <span className={styles.name}>{person.name[lang]}</span>
              <span className={styles.role}>{t(`demo.roles.${person.role}`)}</span>
              <span className={styles.line}><MapPin size={15} aria-hidden="true" /> {t(`demo.places.${person.place}`)}</span>
              <span className={styles.line}><Languages size={15} aria-hidden="true" /> {words(person.languages, 'languages').join(', ')}</span>
              <span className={styles.tags}>{words(person.skills, 'skills').map(x => <span key={x}>{x}</span>)}</span>
              <button type="button" className={styles.action} onClick={() => setOpen(person.id)}><CalendarDays size={16} aria-hidden="true" /> {t('demo.book')}</button>
            </div>
          </li>
        ))}
        {onJoin && (
          <li className={styles.join}>
            <button type="button" onClick={onJoin}><Plus size={30} aria-hidden="true" /><strong>{t('demo.joinTitle')}</strong><span>{t('demo.joinText')}</span></button>
          </li>
        )}
      </ul>
    </>
  )
}

/** Simple drawings of the goods, so that no real maker's photo stands for an invented product. */
const ART = {
  panel: <><path d="M46 104 78 26h104l-32 78Z" fill="#1F4C8C" stroke="#A9C6EA" strokeWidth="3" /><path d="M81 104 113 26M115 104l32-78M56 78h104M67 52h104" stroke="#A9C6EA" strokeWidth="2" /></>,
  inverter: <><rect x="78" y="18" width="84" height="96" rx="12" fill="#EEF3F9" /><rect x="92" y="32" width="56" height="24" rx="4" fill="#12305E" /><path d="M99 46h8l4-8 6 14 5-10h9" stroke="#5FD08F" strokeWidth="2.5" fill="none" /><path d="m123 64-14 20h12l-4 18 18-24h-13l4-14Z" fill="#F5A623" /></>,
  battery: <><rect x="70" y="20" width="100" height="92" rx="12" fill="#22436F" stroke="#C4D6EC" strokeWidth="3" />{[34, 53, 72, 91].map((y, i) => <rect key={y} x="84" y={y} width={i ? 72 : 44} height="11" rx="4" fill="#5FD08F" />)}</>,
  mount: <><path d="M44 108 120 44l76 64" fill="none" stroke="#8FA3BC" strokeWidth="9" strokeLinejoin="round" /><path d="M66 74 104 42M78 86l44-37M136 49l38 33" stroke="#EEF3F9" strokeWidth="6" /><path d="M60 82l50-42 10 10-50 42Z" fill="#1F4C8C" stroke="#A9C6EA" strokeWidth="2.5" /></>,
  charger: <><rect x="86" y="18" width="60" height="88" rx="16" fill="#EEF3F9" /><circle cx="116" cy="50" r="17" fill="#12305E" /><path d="m119 38-10 15h9l-4 11 11-15h-8l2-11Z" fill="#F5A623" /><path d="M146 84c30 0 36 6 36 22M116 78v16" stroke="#8FA3BC" strokeWidth="5" fill="none" strokeLinecap="round" /></>,
}

/** Invented products in categories. They can be put on a list to try it, but not bought. */
export function DemoProducts() {
  const { t } = useTranslation()
  const f = useFormat()
  const [demo, change] = useDemo()
  const [only, setOnly] = useState(null)
  const spec = s => (s.unit === 'watts' ? t('products.watts', { value: f.num(s.value) }) : s.unit === 'kwh' ? f.kwh(s.value) : f.kw(s.value))
  const toggle = id => change({ list: demo.list.includes(id) ? demo.list.filter(x => x !== id) : [...demo.list, id] })
  return (
    <>
      <p className={styles.notice}>{t('demo.productsNote')}</p>
      <div className={styles.filters} role="group" aria-label={t('demo.filter')}>
        {[null, ...DEMO_KINDS.map(([kind]) => kind)].map(kind => <button key={kind ?? 'all'} type="button" aria-pressed={only === kind} onClick={() => setOnly(kind)}>{kind ? t(`demo.categories.${kind}`) : <><LayoutGrid size={15} aria-hidden="true" /> {t('demo.all')}</>}</button>)}
        <span className={styles.listCount} role="status"><Heart size={15} aria-hidden="true" /> {t('demo.onList', { count: demo.list.length, value: f.num(demo.list.length) })}</span>
      </div>
      {DEMO_KINDS.filter(([kind]) => !only || kind === only).map(([kind, photo]) => (
        <section key={kind} aria-labelledby={`kind-${kind}`}>
          <div className={styles.band}><Photo name={photo} /><h2 id={`kind-${kind}`}>{t(`demo.categories.${kind}`)}</h2></div>
          <ul className={`${styles.grid} ${styles.wideGrid}`}>
            {DEMO_PRODUCTS.filter(p => p.kind === kind).map(p => (
              <li key={p.id} className={styles.card}>
                <svg viewBox="0 0 240 130" className={styles.art} aria-hidden="true">{ART[kind]}</svg>
                <DemoBadge />
                <div className={styles.body}>
                  <bdi className={styles.name}>{p.name}</bdi>
                  <span className={styles.role}>{[t(`demo.kinds.${kind}`), p.spec && spec(p.spec)].filter(Boolean).join(', ')}</span>
                  <span className={styles.price}>{f.money(p.priceUsd, 'USD')} <small>{t('demo.examplePrice')}</small></span>
                  <button type="button" className={styles.action} aria-pressed={demo.list.includes(p.id)} onClick={() => toggle(p.id)}><Heart size={16} aria-hidden="true" /> {t(demo.list.includes(p.id) ? 'demo.added' : 'demo.add')}</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

/** The same demo items as they will sit in a signed-in account. */
export function DemoInAccount() {
  const { t } = useTranslation()
  const f = useFormat()
  const [demo, change] = useDemo()
  const list = DEMO_PRODUCTS.filter(p => demo.list.includes(p.id))
  return (
    <div className={styles.account}>
      <section aria-labelledby="calls">
        <h2 id="calls">{t('demo.calls')}</h2>
        {demo.booking ? <DemoBookingCard booking={demo.booking} onCancel={() => change({ booking: null })} />
          : <p className={styles.empty}>{t('demo.noCalls')} <Link to="/engineers">{t('demo.goEngineers')}</Link></p>}
      </section>
      <section aria-labelledby="list">
        <h2 id="list">{t('demo.myList')}</h2>
        {list.length === 0 ? <p className={styles.empty}>{t('demo.noList')} <Link to="/products">{t('demo.goMarket')}</Link></p> : (
          <ul className={styles.list}>
            {list.map(p => <li key={p.id}><bdi>{p.name}</bdi> <DemoBadge /> <span>{f.money(p.priceUsd, 'USD')}</span></li>)}
          </ul>
        )}
      </section>
    </div>
  )
}
