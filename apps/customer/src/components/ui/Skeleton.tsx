import { cn } from '../../utils/cn'

/** A grey block standing in for content that is still loading. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block animate-pulse rounded-lg bg-progress-track', className)}
    />
  )
}

export interface SkeletonGroupProps {
  /** Announced to screen readers while the placeholders are shown. */
  label: string
  count: number
  className?: string
}

/** Placeholders shaped like `RecipeCard`, for recipe grids. */
export function RecipeGridSkeleton({ className, count, label }: SkeletonGroupProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={cn('grid gap-3', className)}>
        {Array.from({ length: count }, (_, index) => (
          <div
            className="overflow-hidden rounded-card border border-light-border bg-white"
            key={index}
          >
            <Skeleton className="h-[112px] rounded-none md:h-[160px]" />
            <div className="p-3">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="mt-3 h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Placeholders shaped like the saved and history rows. */
export function RecipeRowsSkeleton({ className, count, label }: SkeletonGroupProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={cn('grid gap-3', className)}>
        {Array.from({ length: count }, (_, index) => (
          <div
            className="flex items-center gap-4 rounded-card border border-light-border bg-white p-2.5"
            key={index}
          >
            <Skeleton className="h-[88px] w-[88px] shrink-0" />
            <div className="flex-1">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="mt-3 h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
