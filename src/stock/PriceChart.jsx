import { useId } from 'react'

const W = 320
const H = 140

export default function PriceChart({ points, up }) {
  const gradientId = useId()
  if (!points) return <div className="sb-chart sb-chart-empty">차트 불러오는 중…</div>
  if (points.length < 2) return <div className="sb-chart sb-chart-empty">차트 데이터가 없어요</div>

  const values = points.map((p) => p.c)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const x = (i) => (i / (points.length - 1)) * W
  const y = (v) => H - 8 - ((v - min) / span) * (H - 16)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.c).toFixed(1)}`).join('')
  const color = up ? 'var(--sb-up)' : 'var(--sb-down)'

  return (
    <svg className="sb-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="가격 차트">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}L${W},${H}L0,${H}Z`} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
