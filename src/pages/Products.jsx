import { useTranslation } from 'react-i18next'
import { logProductClick } from '../lib/supabase'
import styles from './Products.module.css'

// Only names and manufacturer sites. Specifications belong to the equipment
// library, where every value has a datasheet.
const CATEGORIES = [
  { id: 'panels', icon: 'ti-solar-panel', products: [
    { id: 'jinko', name: 'Tiger Neo', supplier: 'Jinko Solar', link: 'https://www.jinkosolar.com' },
    { id: 'longi', name: 'Hi-MO', supplier: 'LONGi', link: 'https://www.longi.com' },
    { id: 'canadian', name: 'HiKu', supplier: 'Canadian Solar', link: 'https://www.canadiansolar.com' },
  ] },
  { id: 'inverters', icon: 'ti-bolt', products: [
    { id: 'growatt', name: 'SPH', supplier: 'Growatt', link: 'https://www.ginverter.com' },
    { id: 'solis', name: 'S6', supplier: 'Solis', link: 'https://www.solisinverters.com' },
    { id: 'sungrow', name: 'SH', supplier: 'Sungrow', link: 'https://www.sungrowpower.com' },
  ] },
  { id: 'batteries', icon: 'ti-battery-charging', products: [
    { id: 'byd', name: 'Battery-Box', supplier: 'BYD', link: 'https://www.bydbatterybox.com' },
    { id: 'pylontech', name: 'US series', supplier: 'Pylontech', link: 'https://www.pylontech.com.cn' },
    { id: 'tesla', name: 'Powerwall', supplier: 'Tesla', link: 'https://www.tesla.com/powerwall' },
  ] },
]

export default function Products() {
  const { t } = useTranslation()
  return (
    <div className={styles.wrap}>
      <div className={styles.pageHeader}>
        <div className="section-label">{t('products.label')}</div>
        <h1 className={styles.h1}>{t('products.title')}</h1>
        <p className={styles.sub}>{t('products.sub')}</p>
        <p className={styles.sub}>{t('products.transparency')}</p>
      </div>

      {CATEGORIES.map(category => (
        <section key={category.id} className={styles.section}>
          <h2 className={styles.catTitle}><i className={`ti ${category.icon}`} aria-hidden="true" /> {t(`products.${category.id}`)}</h2>
          <div className={styles.productGrid}>
            {category.products.map(p => (
              <div key={p.id} className={styles.productCard}>
                <div className={styles.productName}><bdi>{p.supplier} {p.name}</bdi></div>
                <a
                  className={styles.visit} href={p.link} target="_blank" rel="noopener noreferrer"
                  onClick={() => logProductClick({ productId: p.id, productName: p.name, supplier: p.supplier })}
                >
                  {t('products.visit', { supplier: p.supplier })} <i className="ti ti-external-link" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        </section>
      ))}

      <p className={styles.disclaimer}>{t('products.disclaimer')}</p>
    </div>
  )
}
