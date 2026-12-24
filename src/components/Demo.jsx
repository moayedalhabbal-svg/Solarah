import { useTranslation } from 'react-i18next'
import { BatteryCharging, Frame, PlugZap, SunMedium, User, Zap } from 'lucide-react'
import { DEMO_ENGINEERS, DEMO_PRODUCTS } from '../data/demo.js'
import { useFormat } from '../lib/format.js'
import styles from './Demo.module.css'

const ICONS = { panel: SunMedium, inverter: Zap, battery: BatteryCharging, mount: Frame, charger: PlugZap }

const Badge = () => <span className={styles.badge}>{useTranslation().t('demo.badge')}</span>

/** Invented profiles. They have no contact button, because nobody would answer. */
export function DemoEngineers() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language.startsWith('ar') ? 'ar' : 'en'
  return (
    <>
      <p className={styles.notice}>{t('demo.engineersNote')}</p>
      <ul className={styles.grid}>
        {DEMO_ENGINEERS.map(person => (
          <li key={person.id}>
            <span className={styles.top}><span className={styles.picture}><User size={22} aria-hidden="true" /></span><Badge /></span>
            <span className={styles.name}>{person.name[lang]}</span>
            <span>{t(`demo.roles.${person.role}`)}</span>
            <span>{t(`demo.places.${person.place}`)}</span>
            <span>{person.skills.map(s => t(`demo.skills.${s}`)).join(' · ')}</span>
            <span className={styles.end}>{person.languages.map(l => t(`demo.languages.${l}`)).join(' · ')}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Invented products. They cannot be bought, and no calculation uses them. */
export function DemoProducts() {
  const { t } = useTranslation()
  const f = useFormat()
  const spec = s => (s.unit === 'watts' ? t('products.watts', { value: f.num(s.value) }) : s.unit === 'kwh' ? f.kwh(s.value) : f.kw(s.value))
  return (
    <>
      <p className={styles.notice}>{t('demo.productsNote')}</p>
      <ul className={styles.grid}>
        {DEMO_PRODUCTS.map(product => {
          const Icon = ICONS[product.kind]
          return (
            <li key={product.id}>
              <span className={styles.top}><Icon size={26} aria-hidden="true" /><Badge /></span>
              <bdi className={styles.name}>{product.name}</bdi>
              <span>{[t(`demo.kinds.${product.kind}`), product.spec && spec(product.spec)].filter(Boolean).join(' · ')}</span>
              <span>{t('demo.price', { price: f.money(product.priceUsd, 'USD') })}</span>
              <span className={styles.end}>{t('demo.notForSale')}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
