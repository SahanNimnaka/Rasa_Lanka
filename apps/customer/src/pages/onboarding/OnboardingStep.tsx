import { motion, useReducedMotion } from 'framer-motion'
import type { OnboardingStepData } from './onboardingData'

export interface OnboardingStepProps {
  step: OnboardingStepData
}

export function OnboardingStep({ step }: OnboardingStepProps) {
  const prefersReducedMotion = useReducedMotion() ?? false

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby={`${step.id}-title`}
      className="w-full lg:grid lg:grid-cols-2 lg:items-center lg:gap-16"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.25,
        ease: 'easeOut',
      }}
    >
      <div className="relative">
        <img
          alt={step.imageAlt}
          className="onboarding-artwork block w-full"
          height="258"
          src={step.image}
          width="343"
        />
      </div>
      <div className="onboarding-copy">
        <div className="onboarding-title-slot">
          <h1 className="onboarding-step-title" id={`${step.id}-title`}>
            {step.title}
          </h1>
        </div>
        <p className="onboarding-description">{step.description}</p>
      </div>
    </motion.section>
  )
}
