import { colourAt } from './palette'

/** Vertical columns, one per category. */
export function ColumnChart({ data, height = 200 }: { data: Array<{ name: string; count: number }>; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.count))
  return (
    <div>
      <div className="flex items-end gap-3" style={{ height }}>
        {data.map((d, i) => (
          <div className="group flex h-full flex-1 flex-col items-center justify-end" key={d.name}>
            <span className="mb-1 text-xs font-semibold tabular-nums text-foreground">{d.count}</span>
            <div
              className="w-full max-w-14 rounded-t-md transition-all duration-500 group-hover:opacity-80"
              style={{ height: `${(d.count / max) * 85}%`, minHeight: 4, background: `linear-gradient(180deg, ${colourAt(i)}, ${colourAt(i)}cc)` }}
              title={`${d.name}: ${d.count}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 border-t border-light-border pt-2">
        {data.map((d) => (
          <span className="flex-1 break-words text-center text-[11px] leading-tight text-muted" key={d.name} title={d.name}>
            {d.name}
          </span>
        ))}
      </div>
    </div>
  )
}
