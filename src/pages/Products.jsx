import { useTranslation } from 'react-i18next'
import { BatteryCharging, ExternalLink, ShoppingCart, SunMedium, Zap } from 'lucide-react'
import { DemoProducts } from '../components/Demo.jsx'
import PageHero from '../components/PageHero.jsx'
import { Section } from '../components/result/Parts.jsx'
import { SHOW_DEMO } from '../data/demo.js'
import { BATTERIES, INVERTERS, MODULES } from '../data/equipment.js'
import { useFormat } from '../lib/format.js'
import { logProductClick } from '../lib/supabase'
import result from '../components/result/result.module.css'

// For each kind of equipment: the column names (in `products`) and the values under them.
const KINDS = [
  { id: 'panels', icon: SunMedium, list: MODULES, columns: {
    power: (m, f, t) => t('products.watts', { value: f.num(m.powerW) }),
    size: (m, f, t) => t('products.metres', { length: m.lengthM, width: m.widthM }),
    openVoltage: (m, f) => f.volts(m.voc, 1),
    heat: (m, f) => f.change(m.tempCoeffPmax, 2),
  } },
  { id: 'inverters', icon: Zap, list: INVERTERS, columns: {
    power: (i, f) => f.kw(i.acPowerKw),
    phases: (i, f) => f.num(i.phases),
    maxVoltage: (i, f) => f.volts(i.maxDcV),
    efficiency: (i, f) => f.percent(i.efficiency, 1),
    withBattery: (i, f, t) => t(i.batteryV ? 'products.yes' : 'products.no'),
  } },
  { id: 'batteries', icon: BatteryCharging, list: BATTERIES, columns: {
    usable: (b, f) => f.kwh(b.usableKwh),
    power: (b, f) => f.kw(b.powerKw),
    voltage: (b, f) => f.volts(b.nominalV),
  } },
]

function Datasheet({ product }) {
  const { t } = useTranslation()
  const model = `${product.maker} ${product.model}`
  return (
    <a href={product.datasheet} target="_blank" rel="noopener noreferrer" aria-label={t('products.datasheetOf', { model })}
      onClick={() => logProductClick({ productId: product.id, productName: product.model, supplier: product.maker })}>
      {t('products.datasheet')} <ExternalLink size={13} aria-hidden="true" />
    </a>
  )
}

export default function Products() {
  const { t } = useTranslation()
  const f = useFormat()
  return (
    <main>
      <PageHero photo="sky" icon={ShoppingCart} label={t('nav.products')} title={t('demo.marketTitle')} text={t('demo.marketText')} />
      <div className={result.page}>
        {SHOW_DEMO && <DemoProducts />}
        <Section id="equipment" title={t('products.title')} intro={t('products.sub', { date: f.date(MODULES[0].accessed) })}>
          <p className={result.banner}>{t('products.disclaimer')} {t('products.transparency')}</p>
          {KINDS.map(({ id, icon: Icon, list, columns }) => (
            <details key={id} className={result.fold} open={id === 'panels'}>
              <summary><Icon size={20} aria-hidden="true" /> <h3>{t(`products.${id}`)}</h3></summary>
              <div className={result.cards}>
                {list.map(p => (
                  <article key={p.id} className={result.card}>
                    <h3><bdi>{p.maker} {p.model}</bdi></h3>
                    <dl>{Object.entries(columns).map(([name, show]) => <div key={name}><dt>{t(`products.${name}`)}</dt><dd>{show(p, f, t)}</dd></div>)}</dl>
                    <p className={result.sheet}><Datasheet product={p} /></p>
                  </article>
                ))}
              </div>
            </details>
          ))}
        </Section>
      </div>
    </main>
  )
}
