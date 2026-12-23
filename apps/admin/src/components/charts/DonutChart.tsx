import { colourFor } from './palette'

export function DonutChart({
  data,
  centreLabel,
  format = (n) => n.toLocaleString(),
}: {
  data: Array<{ name: string; count: number }>
  centreLabel: string
  format?: (n: number) => string
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0)
  const radius = 70
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg aria-label={`${centreLabel}: ${total}`} className="h-44 w-44 shrink-0" role="img" viewBox="0 0 180 180">
        <circle cx="90" cy="90" fill="none" r={radius} stroke="#f1f5f9" strokeWidth="22" />
        {total > 0 &&
          data.map((d, i) => {
            const length = (d.count / total) * circumference
            const segment = (
              <circle
                cx="90"
                cy="90"
                fill="none"
                key={d.name}
                r={radius}
                stroke={colourFor(d.name, i)}
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                strokeWidth="22"
                transform="rotate(-90 90 90)"
              >
                <title>{`${d.name}: ${d.count}`}</title>
              </circle>
            )
            offset += length
            return segment
          })}
        <text className="fill-foreground" fontSize="26" fontWeight="700" textAnchor="middle" x="90" y="92">
          {format(total)}
        </text>
        <text fill="#64748b" fontSize="11" textAnchor="middle" x="90" y="112">
          {centreLabel}
        </text>
      </svg>
      <ul className="min-w-40 flex-1 space-y-2 text-sm">
        {data.map((d, i) => (
          <li className="flex items-center gap-2" key={d.name}>
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: colourFor(d.name, i) }} />
            <span className="truncate capitalize text-muted">{d.name.replace(/_/g, ' ')}</span>
            <span className="ml-auto font-semibold text-foreground">{format(d.count)}</span>
            <span className="w-10 text-right text-xs text-muted">{total ? Math.round((d.count / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
