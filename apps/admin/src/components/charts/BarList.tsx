import { colourAt } from './palette'

export function BarList({
  data,
  emptyText = 'No data in this period.',
  colourful = false,
}: {
  data: Array<{ name: string; count: number; hint?: string | null }>
  emptyText?: string
  colourful?: boolean
}) {
  if (data.length === 0 || data.every((d) => d.count === 0)) {
    return <p className="py-6 text-center text-sm text-muted">{emptyText}</p>
  }
  const max = Math.max(1, ...data.map((d) => d.count))
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.name}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate text-foreground">
              {d.name}
              {d.hint && <span className="ml-2 text-xs text-muted">{d.hint}</span>}
            </span>
            <span className="font-semibold tabular-nums">{d.count.toLocaleString()}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-accent">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(d.count / max) * 100}%`, background: colourful ? colourAt(i) : colourAt(0) }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
