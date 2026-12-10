import { Button } from '../ui/Button'

export interface AuthPlaceholderPanelProps {
  onOpenHome: () => void
}

/** Lets visitors browse public recipes without an account. */
export function AuthPlaceholderPanel({ onOpenHome }: AuthPlaceholderPanelProps) {
  return (
    <section aria-label="Guest access" className="mt-6 text-center">
      <Button
        className="min-h-8 px-2 text-xs font-semibold text-secondary-text underline underline-offset-4"
        onClick={onOpenHome}
        size="sm"
        variant="ghost"
      >
        Browse recipes as a guest
      </Button>
    </section>
  )
}
