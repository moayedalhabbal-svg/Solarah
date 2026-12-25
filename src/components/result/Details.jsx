import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BatteryCharging, Download, SunMedium, Zap } from 'lucide-react'
import RoofPlan from '../drawings/RoofPlan.jsx'
import SingleLine from '../drawings/SingleLine.jsx'
import { groupLayouts, partsList } from '../../engine/plan.js'
import { downloadCsv } from '../../lib/csv.js'
import { directionKey } from '../../lib/direction.js'
import { downloadSvg } from '../../lib/download.js'
import { useFormat } from '../../lib/format.js'
import { DataTable, Section } from './Parts.jsx'
import styles from './result.module.css'

/** A part of the page that beginners can leave closed. On paper it is always open. */
function Fold({ title, print, children }) {
  return print ? <><h3>{title}</h3>{children}</> : <details className={styles.fold}><summary><h3>{title}</h3></summary>{children}</details>
}

const Datasheet = ({ href, label }) => <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>

export default function Details({ design, name, print = false }) {
  const { t } = useTranslation()
  const f = useFormat()
  const roof = useRef(null), diagram = useRef(null)
  const [dark, setDark] = useState(false)
  const { module, inverter, battery, array, electrical: e } = design
  const d = (key, values) => t(`result.details.${key}`, values)

  const equipment = [
    [d('panel'), `${f.num(design.panelCount)} × ${module.maker} ${module.model}`, t('result.details.panelData', { watts: f.num(module.powerW), size: `\u2066${f.num(module.lengthM, 3)} × ${f.num(module.widthM, 3)}\u2069` }), module],
    [d('inverter'), `${f.num(inverter.units)} × ${inverter.model.maker} ${inverter.model.model}`, f.kw(inverter.model.acPowerKw), inverter.model],
    battery && [d('battery'), `${f.num(battery.quantity)} × ${battery.model.maker} ${battery.model.model}`, d('usable', { kwh: f.kwh(battery.usableKwh) }), battery.model],
  ].filter(Boolean)

  const wiring = groupLayouts(design).flatMap(g => g.trackers.map(x => [
    f.span(g.units[0], g.units.at(-1)), x.tracker, x.strings, x.modulesPerString,
  ]))

  const cables = [['string', e.string], ['inverterAc', e.inverterAc], ['mainAc', e.mainAc], ['battery', e.battery]].filter(([, c]) => c).map(([id, c]) => [
    d(`cableNames.${id}`), f.metres(c.lengthM), c.sizeMm2 === null ? d('noSize') : `${c.runs > 1 ? `${c.runs} × ` : ''}${t('units.mm2', { value: f.num(c.sizeMm2, 1) })}`,
    f.percent(c.dropFraction, 1), c.breakerA ? f.amps(c.breakerA, 0) : id === 'string' && e.fuse.required ? d('fuse', { size: f.amps(e.fuse.sizeA, 0) }) : '–',
  ])

  const shown = values => Object.fromEntries(Object.entries(values ?? {}).map(([k, v]) => [k, typeof v === 'number' ? f.num(v, 1) : v]))
  const parts = partsList(design).map(p => [t(`parts.${p.id}`, shown(p.values)), p.quantity, t(`parts.units.${p.unit}`)])
  const saveParts = () => downloadCsv('solarah-parts.csv', [[d('part'), d('quantity'), d('unit')], ...parts])
  const Save = ({ onClick, children }) => (print ? null : <button type="button" className={styles.button} onClick={onClick}><Download size={16} aria-hidden="true" /> {children}</button>)

  return (
    <Section id="details" title={d('title')}>
      {print ? (
        <>
          <h3>{d('equipment')}</h3>
          <DataTable caption={d('equipment')} columns={[d('item'), d('model'), d('data'), d('datasheet')]}
            rows={equipment.map(([item, model, data, x]) => [item, <span key="m" dir="ltr">{model}</span>, <bdi key="d">{data}</bdi>, <Datasheet key="l" href={x.datasheet} label={d('datasheet')} />])} />
        </>
      ) : (
        <div className={styles.cards}>
          {equipment.map(([item, model, data, x]) => {
            const Icon = x === module ? SunMedium : x === inverter.model ? Zap : BatteryCharging
            return (
              <article key={item} className={styles.gear}>
                <span className={styles.gearIcon}><Icon size={26} strokeWidth={1.6} aria-hidden="true" /></span>
                <h3>{item}</h3>
                <dl><dt className={styles.hidden}>{d('model')}</dt><dd dir="ltr">{model}</dd><dt className={styles.hidden}>{d('data')}</dt><dd><bdi>{data}</bdi></dd><dt className={styles.hidden}>{d('datasheet')}</dt><dd><Datasheet href={x.datasheet} label={d('datasheet')} /></dd></dl>
              </article>
            )
          })}
        </div>
      )}
      <p className={styles.small}>{d('equipmentNote')}</p>

      <h3>{array.roof ? d('roof') : d('array')}</h3>
      <p>{d('tilt', { tilt: f.num(array.tiltDeg), direction: t(directionKey(array.azimuthDeg)) })}. {d('weight', { kg: f.num(array.weightKg) })}</p>
      {array.roof ? (
        <>
          <p>{t('plan.summary', { width: f.metres(array.roof.widthM), depth: f.metres(array.roof.depthM), setback: f.metres(array.roof.setbackM) })} {d('roofText', { count: f.num(design.panelCount), capacity: f.num(array.fit.capacity), pitch: f.metres(array.fit.rowPitchM) })} {t('plan.key')}</p>
          <div className={styles.paper} tabIndex={0} role="region" aria-label={t('plan.title')}><RoofPlan design={design} svgRef={roof} /></div>
          <Save onClick={() => downloadSvg(roof.current, 'solarah-roof-plan.svg')}>{d('downloadSvg')}</Save>
        </>
      ) : <p>{d('roofNeed', { area: f.num(array.areaM2) })}</p>}

      <Fold title={d('strings')} print={print}>
      <DataTable plain caption={d('strings')} columns={[d('inverterNo'), d('tracker'), d('stringsIn'), d('panelsIn')]} rows={wiring} />
      </Fold>

      <Fold title={d('cables')} print={print}>
      <DataTable caption={d('cables')} columns={[d('cable'), d('length'), d('size'), d('drop'), d('breaker')]} rows={cables} />
      <p className={styles.small}>{d('cablesNote')}</p>
      </Fold>

      <Fold title={d('diagram')} print={print}>
        {!print && (
          <>
            <p className={styles.swipe}>{t('sld.scroll')}</p>
            <label className={styles.option}><input type="checkbox" checked={dark} onChange={e => setDark(e.target.checked)} /> {t('sld.dark')}</label>
          </>
        )}
        {/* Focusable so that keyboard users can scroll it too. */}
        <div className={styles.paper} data-dark={dark || undefined} tabIndex={0} role="region" aria-label={d('diagram')} dir="ltr"><SingleLine design={design} name={name} dark={dark} svgRef={diagram} /></div>
        <Save onClick={() => downloadSvg(diagram.current, 'solarah-single-line-diagram.svg')}>{d('downloadSvg')}</Save>
      </Fold>

      <Fold title={d('bom')} print={print}>
      <DataTable plain caption={d('bom')} columns={[d('part'), d('quantity'), d('unit')]} rows={parts} />
      <p className={styles.small}>{t('parts.note')}</p>
      <Save onClick={saveParts}>{d('downloadCsv')}</Save>
      </Fold>

    </Section>
  )
}
