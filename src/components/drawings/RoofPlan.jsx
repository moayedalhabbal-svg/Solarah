import { useTranslation } from 'react-i18next'
import { listStrings } from '../../engine/plan.js'
import { directionKey } from '../../lib/direction.js'
import { useFormat } from '../../lib/format.js'
import { useWidth } from '../../lib/useWidth.js'

const COLOURS = ['#F2B84B', '#7CC7B8', '#B9AEF5', '#F2A07B']
const FONT = "'Inter Variable', Inter, 'Cairo Variable', Cairo, 'Helvetica Neue', Arial, sans-serif"
const MAX_WIDTH = 760, MARGIN = 44, TEXT = 13

/** Plan of the free area with every panel, drawn to scale. The near edge, where panels face, is at the bottom. */
export default function RoofPlan({ design, svgRef }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  const [ref, measured] = useWidth()
  const width = Math.min(MAX_WIDTH, measured)
  const { roof, fit, panels, azimuthDeg } = design.array
  const scale = Math.min((width - 2 * MARGIN) / roof.widthM, 460 / roof.depthM)
  const w = roof.widthM * scale, h = roof.depthM * scale
  const left = (width - w) / 2, top = 40, height = h + 110
  const owner = listStrings(design).flatMap((s, i) => Array(s.panels).fill(i))
  const labelled = new Set()
  const pw = fit.panelWidthM * scale, ph = fit.panelDepthM * scale
  const rtl = i18n.language === 'ar' ? { direction: 'rtl' } : {}
  return (
    <div ref={ref} dir="ltr">
      <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={t('plan.title')} fontFamily={FONT} style={{ background: '#fff', display: 'block' }}>
        <rect width={width} height={height} fill="#fff" />
        <rect x={left} y={top} width={w} height={h} fill="#F9FAFB" stroke="#111827" strokeWidth="1.5" />
        <rect x={left + roof.setbackM * scale} y={top + roof.setbackM * scale} width={w - 2 * roof.setbackM * scale} height={h - 2 * roof.setbackM * scale} fill="none" stroke="#6B7280" strokeDasharray="5 4" />
        {panels.map((p, i) => {
          const string = owner[i] ?? 0
          const x = left + p.xM * scale, y = top + h - p.yM * scale - ph
          const first = !labelled.has(string) && pw > 14 && ph > 12
          labelled.add(string)
          return (
            <g key={i}>
              <rect x={x} y={y} width={pw} height={ph} fill={COLOURS[string % COLOURS.length]} stroke="#374151" strokeWidth="0.6" />
              {first && <text x={x + pw / 2} y={y + ph / 2 + 4} fontSize="12" fontWeight="700" textAnchor="middle" fill="#111827">{string + 1}</text>}
            </g>
          )
        })}
        <text x={width / 2} y={24} textAnchor="middle" fontSize={TEXT} fill="#111827" {...rtl}>{f.metres(roof.widthM)}</text>
        <text transform={`translate(${left - 14} ${top + h / 2}) rotate(-90)`} textAnchor="middle" fontSize={TEXT} fill="#111827" {...rtl}>{f.metres(roof.depthM)}</text>
        <path d={`M${width / 2} ${top + h + 10}v18m-6-7 6 7 6-7`} fill="none" stroke="#111827" strokeWidth="1.6" />
        <text x={width / 2} y={top + h + 50} textAnchor="middle" fontSize={TEXT} fill="#111827" {...rtl}>{t('plan.facing', { direction: t(directionKey(azimuthDeg)) })}</text>
      </svg>
    </div>
  )
}
