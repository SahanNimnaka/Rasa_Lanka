import type { ReactNode } from 'react'
import { DesktopNavigation } from '../navigation/DesktopNavigation'
import { DesktopFooter } from './DesktopFooter'
import { cn } from '../../utils/cn'

export interface MobileScreenProps {
  children: ReactNode
  className?: string
  'aria-labelledby'?: string
  /** Narrower reading column on desktop for forms and step-by-step screens. */
  width?: 'wide' | 'narrow'
}

/**
 * Screen shell. On phones it is a single 430px column; from 768px it becomes
 * a website layout: full-width sticky top bar, a centred content column and a
 * footer.
 */
export function MobileScreen({
  children,
  className,
  width = 'wide',
  'aria-labelledby': ariaLabelledBy,
}: MobileScreenProps) {
  return (
    <main
      aria-labelledby={ariaLabelledBy}
      className={cn(
        'mobile-screen relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-6 pb-10 text-ink md:max-w-none md:px-0',
        className,
        'md:pb-0',
      )}
    >
      <DesktopNavigation />
      <div
        className={cn(
          'screen-enter relative z-10 mx-auto w-full flex-1 md:px-8 md:pt-8 md:pb-16 lg:px-10',
          width === 'narrow' ? 'md:max-w-[880px]' : 'md:max-w-[1240px]',
        )}
      >
        {children}
      </div>
      <DesktopFooter />
    </main>
  )
}
