import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../lib/format.js'
import { mainNodes, sideNodes } from '../drawings/SingleLine.jsx'
import SystemScene from '../scene/SystemScene.jsx'
import { Section } from './Parts.jsx'
import styles from './result.module.css'

// Which part of the picture shows each part of the wiring.
const IN_PICTURE = { batteryProtection: 'battery', transformer: 'grid' }

/** The system as a chain of parts. Tap one, in the picture or in the chain, to see what it does and its size. */
export default function Connections({ design }) {
  const { t } = useTranslation()
  const f = useFormat()
  const [active, setActive] = useState('array')
  const main = mainNodes(design, t, f)
  const after = main.findIndex(n => n.id === 'inverter') + 1
  const backup = design.systemType === 'hybrid' ? [{ id: 'backup', kind: 'ac', lines: [t('sld.backupLine')] }] : []
  const nodes = [...main.slice(0, after), ...sideNodes(design, t, f).map(n => ({ ...n, side: true })), ...backup.map(n => ({ ...n, side: true })), ...main.slice(after)]
  const index = Math.max(0, nodes.findIndex(n => n.id === active)), node = nodes[index]
  const offGrid = design.systemType === 'offGrid'
  const show = step => setActive(nodes[index + step].id)
  return (
    <Section id="connections" title={t('connect.title')} intro={t('connect.intro')}>
      <div className={styles.explorer}>
        <SystemScene building={design.site.sector} roof={design.array.surface ?? design.surface ?? 'flat'} battery={Boolean(design.battery)} grid={!offGrid} hour={11}
          flow={{ solar: true, home: true, battery: Boolean(design.battery), exported: !offGrid }} active={IN_PICTURE[active] ?? active} onPick={id => nodes.some(n => n.id === id) && setActive(id)} />
        <div className={styles.partCard} aria-live="polite">
          <p className={styles.kind} data-kind={node.kind}>{t(`connect.${node.kind}`)}</p>
          <h3>{t(`sld.${node.id}`)}</h3>
          <p>{t(`connect.what.${node.id}`)}</p>
          <ul>{node.lines.map(line => <li key={line}>{line}</li>)}</ul>
          <div className={styles.walk}>
            <button type="button" className="btn-secondary" disabled={index === 0} onClick={() => show(-1)}>{t('connect.before')}</button>
            <button type="button" className="btn-primary" disabled={index === nodes.length - 1} onClick={() => show(1)}>{t('connect.next')}</button>
          </div>
        </div>
      </div>
      <ol className={styles.chain}>
        {nodes.map(n => (
          <li key={n.id} data-kind={n.kind} data-side={n.side || undefined}>
            <button type="button" aria-pressed={n.id === node.id} onClick={() => setActive(n.id)}>{t(`sld.${n.id}`)}</button>
          </li>
        ))}
      </ol>
      <p className={styles.small}>{t('connect.warning')}</p>
    </Section>
  )
}
