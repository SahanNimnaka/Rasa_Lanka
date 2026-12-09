import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export type CardProps = HTMLAttributes<HTMLDivElement>

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-light-border bg-white p-4 shadow-card transition-all duration-200 sm:p-5',
        className,
      )}
      {...props}
    />
  )
}
