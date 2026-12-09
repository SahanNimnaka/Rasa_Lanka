import { Card } from './ui/Card'
import { cn } from '../utils/cn'

export interface StatsCardProps {
  title: string
  value: number | string
  change?: string
  changePositive?: boolean
}

export function StatsCard({
  title,
  value,
  change,
  changePositive,
}: StatsCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold text-foreground">{value}</span>
      </div>
      <p className="text-sm text-muted mt-1">{title}</p>
      {change !== undefined && (
        <p className={cn(
          'text-xs mt-2',
          changePositive ? 'text-success' : 'text-destructive',
        )}>
          {changePositive ? '\u2191 ' : '\u2193 '}{change}
        </p>
      )}
    </Card>
  )
}
