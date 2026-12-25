import { useTranslation } from 'react-i18next'
import { GRID_STUDY_KW } from '../../engine/limits.js'
import { listStrings } from '../../engine/plan.js'
import { useFormat } from '../../lib/format.js'

// Black on white by default, so it prints and copies well. Power flows from top to bottom.
const WHITE = { paper: '#ffffff', ink: '#111827', soft: '#4B5563', dc: '#B45309', ac: '#1D4ED8' }
const DARK = { paper: '#0B1F3A', ink: '#F3F6FA', soft: '#B9C5D6', dc: '#F5B84A', ac: '#8FB4FF' }
const WIDTH = 820, MAIN_X = 48, SIDE_X = 470, BOX = 40, LINE = 18
const FONT = "'Inter Variable', Inter, 'Cairo Variable', Cairo, 'Helvetica Neue', Arial, sans-serif"

/** Small block drawings, 40 x 40, centred on 0,0. */
const SYMBOLS = {
  array: <><rect x="-18" y="-13" width="36" height="26" /><path d="M-6-13V13M6-13V13M-18 0H18" /></>,
  fuse: <><rect x="-8" y="-15" width="16" height="30" /><path d="M0-20V20" /></>,
  surge: <><rect x="-9" y="-15" width="18" height="30" /><path d="M-5-8 5 0-5 8M0 15V20" /></>,
  isolator: <><path d="M0-20V-9M0 9V20M0 9 11-8" /><circle cy="-9" r="2.5" /><circle cy="9" r="2.5" /></>,
  inverter: <><rect x="-18" y="-18" width="36" height="36" /><path d="M-18 18 18-18M-13-10H-3M-13-6H-3M3 9q3-6 6 0t6 0" /></>,
  breaker: <><path d="M0-20V-9M0 9V20M0 9 11-8M-4-13 4-5M4-13-4-5" /></>,
  board: <><rect x="-18" y="-14" width="36" height="28" /><path d="M-11-6V6M0-6V6M11-6V6" /></>,
  transformer: <><circle cy="-6" r="10" /><circle cy="6" r="10" /></>,
  meter: <><circle r="16" /><text y="4" textAnchor="middle" fontSize="12" stroke="none" fill="currentColor">kWh</text></>,
  grid: <path d="M-10 18 0-18 10 18M-6 4H6M-14-8H14M-8-2H8" />,
  battery: <><path d="M0-20V-6M-14-6H14M-8 2H8M0 2V20" /></>,
}

/** Every part between the panels and the grid, in the order in which the power passes it. */
export function mainNodes(d, t, f) {
  const { inverter, module, electrical: e } = d
  const strings = listStrings(d)
  const lengths = [...new Set(strings.map(s => s.panels))].sort((a, b) => a - b)
  const { model } = inverter
  const cable = c => t('sld.acCable', { runs: c.runs > 1 ? `${c.runs} × ` : '', size: c.sizeMm2 ?? '?', length: f.metres(c.lengthM), current: f.amps(c.currentA) })
  const volts = f.peakVolts(inverter.coldVocV)
  const nodes = [
    { id: 'array', kind: 'dc', lines: [
      t('sld.arrayPanels', { panels: f.num(d.panelCount), watts: f.num(module.powerW), kwp: f.kwp(d.pvPowerKw) }),
      t('sld.arrayStrings', { strings: strings.length, range: f.span(lengths[0], lengths.at(-1)) }),
      t('sld.arrayVolts', { voc: volts, isc: f.amps(module.isc) }),
      t('sld.dcCable', { size: e.string.sizeMm2 ?? '?', length: f.metres(e.string.lengthM), drop: f.percent(e.string.dropFraction, 1) }),
    ] },
  ]
  if (e.fuse.required) nodes.push({ id: 'fuse', kind: 'dc', lines: [t('sld.fuseSize', { amps: e.fuse.sizeA })] })
  nodes.push(
    { id: 'dcSpd', symbol: 'surge', kind: 'dc', lines: [t('sld.dcSpdLine', { volts }), ...(e.fuse.required ? [] : [t('sld.noFuse', { reverse: f.amps(e.fuse.reverseA), limit: f.amps(e.fuse.limitA) })])] },
    { id: 'dcIsolator', symbol: 'isolator', kind: 'dc', lines: [t('sld.dcIsolatorLine', { volts })] },
    { id: 'inverter', kind: 'ac', lines: [
      t('sld.inverterUnits', { units: inverter.units, model: `${model.maker} ${model.model}` }),
      t('sld.inverterPower', { power: f.kw(model.acPowerKw), phase: t(`sld.phase.${model.phases}`) }),
    ] },
    { id: 'acIsolator', symbol: 'isolator', kind: 'ac', lines: [t('sld.acIsolatorLine'), cable(e.inverterAc)] },
    { id: 'acProtection', symbol: 'breaker', kind: 'ac', lines: [t('sld.acProtectionLine', { amps: e.inverterAc.breakerA, rcd: e.rcd.type })] },
  )
  if (e.mainAc) nodes.push({ id: 'combiner', symbol: 'board', kind: 'ac', lines: [t('sld.combinerLine', { amps: e.mainAc.breakerA }), cable(e.mainAc)] })
  if (d.systemType === 'offGrid') return [...nodes, { id: 'loads', symbol: 'board', kind: 'ac', lines: [t('sld.loadsLine')] }]
  nodes.push({ id: 'board', kind: 'ac', lines: [t('sld.boardLine')] })
  if (inverter.acPowerKw > GRID_STUDY_KW) nodes.push({ id: 'transformer', kind: 'ac', lines: [t('sld.transformerLine')] })
  nodes.push(
    { id: 'meter', kind: 'ac', lines: [t('sld.meterLine')] },
    { id: 'grid', kind: 'ac', lines: [t('sld.gridLine', { volts: d.site.phases === 3 ? '400/230' : '230' })] },
  )
  return nodes
}

/** The battery branch of the inverter. */
export function sideNodes(d, t, f) {
  const { battery, electrical: e } = d
  if (!battery) return []
  const nodes = [
    { id: 'batteryProtection', symbol: 'breaker', kind: 'dc', lines: [t('sld.batteryProtectionLine', { amps: e.battery.breakerA, size: `${e.battery.runs > 1 ? `${e.battery.runs} × ` : ''}${e.battery.sizeMm2 ?? '?'}` })] },
    { id: 'battery', kind: 'dc', lines: [
      t('sld.batteryUnits', { quantity: battery.quantity, model: `${battery.model.maker} ${battery.model.model}` }),
      t('sld.batteryKwh', { kwh: f.kwh(battery.usableKwh), volts: f.volts(battery.model.nominalV) }),
    ] },
  ]
  return nodes
}

function place(nodes, startY) {
  let y = startY
  return nodes.map(node => {
    const height = Math.max(BOX, LINE * (node.lines.length + 1)) + 22
    const placed = { ...node, y, height }
    y += height
    return placed
  })
}

export default function SingleLine({ design, name = '', dark = false, svgRef }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const colour = dark ? DARK : WHITE
  const rtl = i18n.language === 'ar'
  // Text always runs rightwards from its symbol. In a right-to-left context that edge is the "end".
  const text = { textAnchor: rtl ? 'end' : 'start', direction: rtl ? 'rtl' : 'ltr' }
  const main = place(mainNodes(design, t, f), 40)
  const inverter = main.find(n => n.id === 'inverter')
  const side = place(sideNodes(design, t, f), inverter.y + BOX / 2 + 34)
  const backup = design.systemType === 'hybrid'
    ? { id: 'backup', symbol: 'board', kind: 'ac', lines: [t('sld.backupLine')], y: inverter.y - 74, height: 62 } : null
  const last = main.at(-1), lastSide = side.at(-1)
  const bottom = Math.max(last.y + last.height, lastSide ? lastSide.y + lastSide.height : 0) + 28
  const height = bottom + 96
  const centre = n => n.y + BOX / 2

  const draw = (n, x) => (
    <g key={n.id} data-node={n.id}>
      <g transform={`translate(${x} ${centre(n)})`} fill={colour.paper} stroke={colour.ink} color={colour.ink} strokeWidth="1.6">{SYMBOLS[n.symbol ?? n.id]}</g>
      <text x={x + 34} y={n.y + 14} fontSize="14" fontWeight="700" fill={colour.ink} {...text}>{t(`sld.${n.id}`)}</text>
      {n.lines.map((l, i) => <text key={i} x={x + 34} y={n.y + 14 + LINE * (i + 1)} fontSize="13" fill={colour.soft} {...text}>{l}</text>)}
    </g>
  )
  const wire = (x, a, b) => <line key={`${a.id}-${b.id}`} x1={x} x2={x} y1={centre(a) + BOX / 2} y2={centre(b) - BOX / 2} stroke={b.kind === 'dc' || b.id === 'inverter' ? colour.dc : colour.ac} strokeWidth="2" />
  const block = key => t(`sld.block.${key}`)

  return (
    <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${height}`} width={WIDTH} height={height} role="img" aria-label={t('sld.title')} fontFamily={FONT} style={{ background: colour.paper, display: 'block' }}>
      <rect width={WIDTH} height={height} fill={colour.paper} />
      <rect x="6" y="6" width={WIDTH - 12} height={height - 12} fill="none" stroke={colour.ink} />
      {main.slice(1).map((n, i) => wire(MAIN_X, main[i], n))}
      {side.length > 0 && (
        <>
          <path d={`M${MAIN_X + 20},${centre(inverter) + 12}H${MAIN_X + 26}V${inverter.y + inverter.height - 14}H${SIDE_X}V${centre(side[0]) - BOX / 2}`} fill="none" stroke={colour.dc} strokeWidth="2" />
          {side.slice(1).map((n, i) => wire(SIDE_X, side[i], n))}
        </>
      )}
      {backup && <path d={`M${MAIN_X + 20},${centre(inverter) - 12}H${MAIN_X + 26}V${inverter.y - 8}H${SIDE_X}V${centre(backup) + 14}`} fill="none" stroke={colour.ac} strokeWidth="2" />}
      {main.map(n => draw(n, MAIN_X))}
      {side.map(n => draw(n, SIDE_X))}
      {backup && draw(backup, SIDE_X)}
      <text x={24} y={bottom - 6} fontSize="13" fill={colour.soft} {...text}>{t('sld.earth')}</text>
      <g transform={`translate(6 ${bottom + 6})`}>
        <path d={`M0 0H${WIDTH - 12}M0 42H${WIDTH - 12}M460 0V42M640 0V42`} stroke={colour.ink} fill="none" />
        {[[14, 'project', name || '–'], [474, 'date', f.date(design.date)], [654, 'revision', design.engineVersion]].map(([x, key, value]) => (
          <g key={key}>
            <text x={x} y={16} fontSize="12" fill={colour.soft} {...text}>{block(key)}</text>
            <text x={x} y={33} fontSize="13" fontWeight="600" fill={colour.ink} {...text}>{value.length > 48 ? `${value.slice(0, 47)}…` : value}</text>
          </g>
        ))}
        <text x={14} y={62} fontSize="13" fontWeight="700" fill={colour.ink} {...text}>{block('status')}</text>
        <text x={474} y={62} fontSize="12" fill={colour.soft} {...text}>{block('symbols')}</text>
      </g>
    </svg>
  )
}
