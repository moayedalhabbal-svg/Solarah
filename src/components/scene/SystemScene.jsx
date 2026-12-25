import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './scene.module.css'

// The whole system as a picture: sun, roof, inverter, battery, meter and grid, with moving power.
// Drawn left to right in every language, because it is a picture and not text.
const SKY = { night: [[8, 20, 42], [17, 36, 66]], dusk: [[38, 58, 104], [226, 128, 72]], day: [[44, 108, 172], [150, 196, 226]] }
const mix = (a, b, x) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * x)).join(' ')})`
const clamp = x => Math.min(1, Math.max(0, x))

/** Sky colours for a sun height between -1 (midnight) and 1 (noon). */
function skyAt(height) {
  const [from, to, x] = height < 0.18 ? [SKY.night, SKY.dusk, clamp((height + 0.15) / 0.33)] : [SKY.dusk, SKY.day, clamp((height - 0.18) / 0.32)]
  return [mix(from[0], to[0], x), mix(from[1], to[1], x)]
}

const STARS = [[70, 60], [150, 120], [240, 44], [330, 84], [420, 36], [520, 70], [610, 40], [700, 96], [790, 54], [845, 130], [40, 170], [200, 180]]
const GROUND = 356

/** Panels as slanted tiles between four corners of a roof face. */
function PanelGrid({ corners: [a, b, c, d], columns, rows }) {
  const point = (u, v) => {
    const top = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], low = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]
    return `${(top[0] + (low[0] - top[0]) * v).toFixed(1)},${(top[1] + (low[1] - top[1]) * v).toFixed(1)}`
  }
  const tiles = []
  for (let r = 0; r < rows; r++) for (let q = 0; q < columns; q++) {
    const [u, w, v, z] = [(q + 0.05) / columns, (q + 0.95) / columns, (r + 0.06) / rows, (r + 0.94) / rows]
    tiles.push(<polygon key={`${r}-${q}`} points={`${point(u, v)} ${point(w, v)} ${point(w, z)} ${point(u, z)}`} />)
  }
  return <g className={styles.panel}>{tiles}</g>
}

/** Panels on stands, as on a flat roof or on the ground. */
const Stands = ({ x, y, count, step = 48 }) => (
  <g>
    {Array.from({ length: count }, (_, i) => (
      <g key={i} transform={`translate(${x + i * step} ${y})`}>
        <path d="M8 0V-10M34 0V-24" className={styles.stand} />
        <g className={styles.panel}><polygon points="0,-6 34,-26 44,-26 10,-6" /><polygon points="1.5,-7.5 17,-16.5 27,-16.5 11.5,-7.5" /></g>
      </g>
    ))}
  </g>
)

const Windows = ({ list, lit }) => list.map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="2" className={styles.window} style={{ fill: lit > 0.5 ? '#FFD27A' : '#BFD9EE' }} />)

function Home({ roof, lit }) {
  const pitched = roof === 'pitched'
  return (
    <g>
      {pitched ? <polygon points="292,232 636,232 588,136 340,136" className={styles.roof} /> : <rect x="304" y="214" width="320" height="18" className={styles.roof} />}
      <rect x="316" y="232" width="296" height={GROUND - 232} className={styles.wall} />
      {pitched && <PanelGrid corners={[[352, 146], [576, 146], [608, 222], [320, 222]]} columns={6} rows={2} />}
      {roof === 'flat' && <Stands x={326} y={214} count={6} />}
      <Windows lit={lit} list={[[340, 260, 52, 42], [536, 260, 52, 42]]} />
      <path d="M366 260V302M340 281H392M562 260V302M536 281H588" className={styles.frame} />
      <rect x="440" y="274" width="48" height={GROUND - 274} rx="2" className={styles.door} /><circle cx="479" cy="318" r="2.5" fill="#F5A623" />
    </g>
  )
}

function Office({ roof, lit }) {
  const floors = [186, 228, 270]
  return (
    <g>
      <rect x="316" y="166" width="296" height={GROUND - 166} className={styles.wall} />
      {roof === 'pitched' ? <><polygon points="304,166 624,166 592,104 336,104" className={styles.roof} /><PanelGrid corners={[[346, 110], [582, 110], [608, 160], [320, 160]]} columns={7} rows={1} /></> : <rect x="306" y="154" width="316" height="14" className={styles.roof} />}
      {roof === 'flat' && <Stands x={326} y={154} count={6} />}
      <Windows lit={lit} list={floors.flatMap(y => [0, 1, 2, 3, 4].map(i => [334 + i * 54, y, 42, 26]))} />
      <rect x="430" y="312" width="68" height={GROUND - 312} rx="2" className={styles.door} /><path d={`M464 312V${GROUND}`} className={styles.frame} />
    </g>
  )
}

function Plant({ roof, lit }) {
  return (
    <g>
      <rect x="318" y="96" width="24" height="110" className={styles.roof} />
      <rect x="290" y="206" width="334" height={GROUND - 206} className={styles.wall} />
      {roof === 'pitched'
        ? [0, 1, 2].map(i => <g key={i}><polygon points={`${290 + i * 111},206 ${290 + i * 111},158 ${401 + i * 111},206`} className={styles.roof} /><PanelGrid corners={[[296 + i * 111, 163], [391 + i * 111, 203], [391 + i * 111, 206], [296 + i * 111, 170]]} columns={3} rows={1} /></g>)
        : <rect x="280" y="194" width="354" height="14" className={styles.roof} />}
      {roof === 'flat' && <Stands x={352} y={194} count={5} step={52} />}
      <Windows lit={lit} list={[0, 1, 2, 3, 4, 5].map(i => [306 + i * 52, 228, 38, 24])} />
      <rect x="330" y="282" width="92" height={GROUND - 282} className={styles.door} /><path d="M330 300H422M330 318H422M330 336H422" className={styles.frame} />
      <rect x="500" y="296" width="40" height={GROUND - 296} className={styles.door} />
    </g>
  )
}

const BUILDINGS = { residential: Home, commercial: Office, industrial: Plant }
const ROOF_EXIT = { residential: { flat: [604, 206], pitched: [600, 200] }, commercial: { flat: [604, 146], pitched: [600, 150] }, industrial: { flat: [616, 186], pitched: [612, 200] } }

/** A cable, with dashes that move along it while power flows. `reverse` turns them around. */
function Cable({ d, on, reverse, kind, marked }) {
  return (
    <g data-marked={marked || undefined} className={styles.cable}>
      <path d={d} className={styles.wire} />
      {on && <path d={d} className={styles.flow} data-kind={kind} data-reverse={reverse || undefined} />}
    </g>
  )
}

/**
 * building: residential, commercial or industrial. roof: flat, pitched or ground. hour: 0 to 24.
 * flow: which cables carry power, any of { solar, home, battery, imported, exported }.
 * active: the part to light up. onPick(part): called when a part is clicked.
 */
export default function SystemScene({ building = 'residential', roof = 'pitched', battery = false, grid = true, hour = 12, sunrise = 6, sunset = 18, flow = {}, active, onPick, label, panels = true }) {
  const { t } = useTranslation()
  const id = useId()
  const Building = BUILDINGS[building]
  // The sun follows half a circle by day and stays under the horizon at night.
  const day = (hour - sunrise) / (sunset - sunrise)
  const height = day >= 0 && day <= 1 ? Math.sin(day * Math.PI) : -Math.min(1, Math.min(Math.abs(hour - sunrise), Math.abs(hour - sunset), 24 - Math.abs(hour - sunset)) / 3)
  const [high, low] = skyAt(height)
  const sun = [70 + clamp(day) * 740, 318 - Math.max(0, height) * 262]
  const dark = clamp((0.12 - height) / 0.25)
  const [rx, ry] = roof === 'ground' ? [252, 346] : ROOF_EXIT[building][roof]
  const dc = roof === 'ground' ? `M${rx} ${ry}V376H668V282` : `M${rx} ${ry}H668V226`
  const part = id => ({ 'data-part': id, 'data-active': active === id || undefined, className: styles.part, ...(onPick && { onClick: () => onPick(id), style: { cursor: 'pointer' } }) })
  const name = (id, x, y) => <text x={x} y={y} textAnchor="middle" className={styles.name}>{t(`scene.${id}`)}</text>
  return (
    <svg viewBox="0 0 880 410" className={styles.scene} role="img" aria-label={label ?? t('scene.label')} direction="ltr">
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={high} /><stop offset="1" stopColor={low} /></linearGradient>
        <radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFE9B0" stopOpacity="0.9" /><stop offset="0.3" stopColor="#FFC763" stopOpacity="0.45" /><stop offset="1" stopColor="#F5A623" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="880" height="410" fill={`url(#${id}sky)`} />
      <g fill="#fff" opacity={dark * 0.8}>{STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r={x % 3 ? 1.2 : 1.8} />)}<path d="M770 62a22 22 0 1 0 20 32 18 18 0 0 1-20-32Z" /></g>
      {height > -0.1 && <g {...part('sun')}><circle cx={sun[0]} cy={sun[1]} r="96" fill={`url(#${id}glow)`} /><circle cx={sun[0]} cy={sun[1]} r="25" fill="#FFD36B" /></g>}
      <path d="M0 316Q160 268 330 314T640 306 880 312V410H0Z" fill="#17365C" opacity="0.75" />
      <rect y={GROUND} width="880" height="54" fill="#0E2747" /><path d={`M0 ${GROUND}H880`} stroke="#2F5C4A" strokeWidth="5" />
      {[[36, 1], [286, 0.75]].map(([x, s]) => (roof === 'ground' && x < 280) || (building !== 'residential' && x > 200) ? null : <g key={x} transform={`translate(${x} ${GROUND}) scale(${s})`}><rect x="-3" y="-30" width="6" height="30" fill="#5B4632" /><circle cy="-48" r="24" fill="#2F6B4F" /><circle cx="-13" cy="-36" r="15" fill="#285E45" /></g>)}

      <Building roof={panels ? roof : roof === 'pitched' ? 'pitched' : 'bare'} lit={dark} />
      {panels && <g {...part('array')}>{roof === 'ground' ? <Stands x={44} y={GROUND} count={4} step={52} /> : <rect x={building === 'industrial' ? 290 : 316} y={building === 'residential' ? 136 : building === 'commercial' ? 104 : 158} width="300" height={building === 'residential' ? 92 : 54} className={styles.zone} />}</g>}

      <Cable d={dc} on={flow.solar} kind="solar" marked={['array', 'fuse', 'dcSpd', 'dcIsolator'].includes(active)} />
      <Cable d="M650 252H596" on={flow.home} kind="home" marked={['acIsolator', 'acProtection', 'combiner', 'board', 'loads', 'backup'].includes(active)} />
      {battery && <Cable d="M668 282V310" on={flow.battery} reverse kind="battery" marked={['battery', 'batteryProtection'].includes(active)} />}
      {grid && <Cable d="M690 254H742V262M758 280H800V196" on={flow.imported || flow.exported} reverse={flow.imported} kind="grid" marked={['meter', 'grid', 'transformer'].includes(active)} />}

      <g {...part('inverter')}><rect x="646" y="226" width="44" height="56" rx="6" className={styles.box} /><rect x="654" y="236" width="28" height="13" rx="2" fill="#0B1F3A" /><path d="M668 257l-6 10h6l-2 9 8-12h-6l3-7z" fill="#F5A623" /></g>
      {battery && <g {...part('battery')}><rect x="640" y="310" width="56" height={GROUND - 310} rx="5" className={styles.box} /><path d="M648 324H688M648 334H688M648 344H674" stroke="#5FD08F" strokeWidth="4" strokeLinecap="round" /></g>}
      {grid && <><g {...part('meter')}><path d={`M750 298V${GROUND}`} stroke="#8FA3BC" strokeWidth="5" /><circle cx="750" cy="280" r="18" className={styles.box} /><path d="M740 284a11 11 0 0 1 20 0M750 283l5-7" fill="none" stroke="#0B1F3A" strokeWidth="2" /></g>
        <g {...part('grid')} fill="none" stroke="#9FB2C9" strokeWidth="3"><path d={`M782 ${GROUND} 800 150 818 ${GROUND}M776 196H824M782 172H818M790 262 811 224M793 224 814 300M786 300 811 262M784 ${GROUND - 14} 814 300`} /><path d="M824 196Q852 212 880 204M818 172Q850 188 880 180" strokeWidth="1.6" /></g></>}
      <g className={styles.names}>
        {panels && name('array', roof === 'ground' ? 150 : 464, roof === 'ground' ? 306 : building === 'residential' ? (roof === 'flat' ? 174 : 126) : building === 'commercial' ? (roof === 'flat' ? 116 : 94) : 146)}
        {name('inverter', 724, 220)}
        {battery && name('battery', 668, 376)}
        {grid && <>{name('meter', 750, 376)}{name('grid', 822, 138)}</>}
      </g>
    </svg>
  )
}
