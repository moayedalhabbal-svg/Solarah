import { useTranslation } from 'react-i18next'
import { ExternalLink } from 'lucide-react'
import { DemoProducts } from '../components/Demo.jsx'
import { DataTable, Section } from '../components/result/Parts.jsx'
import { SHOW_DEMO } from '../data/demo.js'
import { BATTERIES, INVERTERS, MODULES } from '../data/equipment.js'
import { useFormat } from '../lib/format.js'
import { logProductClick } from '../lib/supabase'
import result from '../components/result/result.module.css'

// For each kind of equipment: the column names (in `products`) and the values under them.
const KINDS = [
  { id: 'panels', list: MODULES, columns: {
    power: (m, f, t) => t('products.watts', { value: f.num(m.powerW) }),
    size: (m, f, t) => t('products.metres', { length: m.lengthM, width: m.widthM }),
    openVoltage: (m, f) => f.volts(m.voc, 1),
    heat: (m, f) => f.change(m.tempCoeffPmax, 2),
  } },
  { id: 'inverters', list: INVERTERS, columns: {
    power: (i, f) => f.kw(i.acPowerKw),
    phases: (i, f) => f.num(i.phases),
    maxVoltage: (i, f) => f.volts(i.maxDcV),
    efficiency: (i, f) => f.percent(i.efficiency, 1),
    withBattery: (i, f, t) => t(i.batteryV ? 'products.yes' : 'products.no'),
  } },
  { id: 'batteries', list: BATTERIES, columns: {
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
    <main className={result.page}>
      <h1 className={result.title}>{t('products.title')}</h1>
      <p className={result.intro}>{t('products.sub', { date: f.date(MODULES[0].accessed) })}</p>
      <p className={result.banner}>{t('products.disclaimer')} {t('products.transparency')}</p>
      {KINDS.map(({ id, list, columns }) => (
        <Section key={id} id={id} title={t(`products.${id}`)}>
          <DataTable columns={[t('products.model'), ...Object.keys(columns).map(c => t(`products.${c}`)), t('products.datasheet')]}
            rows={list.map(p => [<bdi key="m">{p.maker} {p.model}</bdi>, ...Object.values(columns).map(show => show(p, f, t)), <Datasheet key="d" product={p} />])} />
        </Section>
      ))}
      {SHOW_DEMO && <Section id="demo" title={t('demo.productsTitle')}><DemoProducts /></Section>}
    </main>
  )
}
