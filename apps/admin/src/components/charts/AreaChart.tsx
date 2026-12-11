import { useId, useState } from 'react'

export interface Series {
  key: string
  label: string
  colour: string
}

export function AreaChart({
  data,
  series,
  height = 260,
}: {
  data: Array<Record<string, number | string>>
  series: Series[]
  height?: number
}) {
  const gradientId = useId()
  const [hover, setHover] = useState<number | null>(null)
  const width = 800
  const pad = { top: 16, right: 16, bottom: 28, left: 36 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const max = Math.max(1, ...data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0)))
  const niceMax = Math.ceil(max / 4) * 4 || 4
  const x = (i: number) => pad.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW)
  const y = (v: number) => pad.top + innerH - (v / niceMax) * innerH
  const labelEvery = Math.max(1, Math.ceil(data.length / 8))

  return (
    <div className="relative">
      <svg
        aria-label={`Chart of ${series.map((s) => s.label).join(', ')}`}
        className="h-auto w-full"
        onMouseLeave={() => setHover(null)}
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        <defs>
          {series.map((s, i) => (
            <linearGradient id={`${gradientId}-${i}`} key={s.key} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={s.colour} stopOpacity="0.28" />
              <stop offset="100%" stopColor={s.colour} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line stroke="#e2e8f0" strokeDasharray="3 4" x1={pad.left} x2={width - pad.right} y1={y(niceMax * t)} y2={y(niceMax * t)} />
            <text fill="#64748b" fontSize="11" textAnchor="end" x={pad.left - 6} y={y(niceMax * t) + 4}>
              {Math.round(niceMax * t)}
            </text>
          </g>
        ))}
        {data.map((row, i) =>
          i % labelEvery === 0 ? (
            <text fill="#64748b" fontSize="11" key={String(row.date)} textAnchor="middle" x={x(i)} y={height - 8}>
              {new Date(`${row.date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
            </text>
          ) : null,
        )}
        {series.map((s, si) => {
          const points = data.map((row, i) => `${x(i)},${y(Number(row[s.key]) || 0)}`)
          if (points.length === 0) return null
          const area = `M${x(0)},${y(0)} L${points.join(' L')} L${x(data.length - 1)},${y(0)} Z`
          return (
            <g key={s.key}>
              <path d={area} fill={`url(#${gradientId}-${si})`} />
              <polyline fill="none" points={points.join(' ')} stroke={s.colour} strokeLinejoin="round" strokeWidth="2.5" />
            </g>
          )
        })}
        {hover !== null && (
          <line stroke="#94a3b8" x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} />
        )}
        {hover !== null &&
          series.map((s) => (
            <circle cx={x(hover)} cy={y(Number(data[hover][s.key]) || 0)} fill="white" key={s.key} r="4.5" stroke={s.colour} strokeWidth="2.5" />
          ))}
        {data.map((row, i) => (
          <rect
            fill="transparent"
            height={innerH}
            key={String(row.date)}
            onMouseEnter={() => setHover(i)}
            width={innerW / Math.max(1, data.length - 1)}
            x={x(i) - innerW / Math.max(1, data.length - 1) / 2}
            y={pad.top}
          />
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 rounded-control border border-light-border bg-white/95 px-3 py-2 text-xs shadow-card"
          style={{ left: `${Math.min(80, (x(hover) / width) * 100)}%` }}
        >
          <p className="mb-1 font-semibold text-foreground">
            {new Date(`${data[hover].date}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })}
          </p>
          {series.map((s) => (
            <p className="flex items-center gap-2" key={s.key}>
              <span className="h-2 w-2 rounded-full" style={{ background: s.colour }} />
              <span className="text-muted">{s.label}</span>
              <span className="ml-auto font-semibold">{data[hover][s.key]}</span>
            </p>
          ))}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
        {series.map((s) => (
          <span className="flex items-center gap-1.5" key={s.key}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.colour }} /> {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}
