import type { ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { PaginationDots } from './PaginationDots'
import './onboarding.css'

export interface OnboardingLayoutProps {
  children: ReactNode
  currentStep: number
  totalSteps: number
  actionLabel: string
  canSkip: boolean
  onAction: () => void
  onSkip: () => void
}

export function OnboardingLayout({
  actionLabel,
  canSkip,
  children,
  currentStep,
  onAction,
  onSkip,
  totalSteps,
}: OnboardingLayoutProps) {
  return (
    <main className="onboarding-screen relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden px-6 text-dark-text md:max-w-none md:px-8 lg:px-12">
      <header className="onboarding-header relative z-10 flex items-center justify-end">
        {canSkip && (
          <Button
            className="min-h-8 px-0 text-sm font-semibold text-secondary-text"
            onClick={onSkip}
            size="sm"
            variant="ghost"
          >
            Skip
          </Button>
        )}
      </header>

      <div className="onboarding-content relative z-10 mx-auto w-full max-w-5xl">
        {children}
      </div>

      <footer className="onboarding-footer absolute inset-x-6 z-10 flex flex-col items-center px-0 pb-0">
        <PaginationDots currentStep={currentStep} totalSteps={totalSteps} />
        <Button
          className="mt-5 h-[50px] min-h-[50px] w-full text-base"
          onClick={onAction}
          size="lg"
        >
          {actionLabel}
        </Button>
      </footer>
    </main>
  )
}
