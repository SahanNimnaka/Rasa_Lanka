import { Button } from '../ui/Button'

export interface AuthPlaceholderPanelProps {
  onOpenHome: () => void
}

export function AuthPlaceholderPanel({
  onOpenHome,
}: AuthPlaceholderPanelProps) {
  return (
    <section aria-label="Guest preview" className="mt-6 text-center">
      <Button
        className="min-h-8 px-2 text-xs font-semibold text-secondary-text underline underline-offset-4"
        onClick={onOpenHome}
        size="sm"
        variant="ghost"
      >
        Open Home preview
      </Button>
    </section>
  )
}
