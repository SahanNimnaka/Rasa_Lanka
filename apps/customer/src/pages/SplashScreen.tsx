import { useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ingredientImageFor } from '../utils/ingredientImages'
import { recipeImageForName } from '../utils/recipePresentation'

export interface SplashScreenProps {
  onComplete?: () => void
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const dhalCurryImage = recipeImageForName('Dhal Curry') ?? undefined
  const redLentilsImage = ingredientImageFor('Red Lentils') ?? undefined
  const coconutMilkImage = ingredientImageFor('Coconut Milk') ?? undefined

  useEffect(() => {
    if (!onComplete) {
      return
    }

    const timeoutId = window.setTimeout(onComplete, 1200)

    return () => window.clearTimeout(timeoutId)
  }, [onComplete])

  return (
    <main
      aria-busy="true"
      className="splash-screen relative min-h-dvh w-full overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full border border-white/10 bg-white/5 blur-sm" />
        <div className="absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-white/5 blur-2xl" />
      </div>

      <motion.section
        animate={{ opacity: 1, y: 0 }}
        aria-labelledby="splash-title"
        className="absolute left-1/2 top-[41.5%] flex w-[calc(100%-3rem)] max-w-80 -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.45,
          ease: 'easeOut',
        }}
      >
        <div className="splash-logo-shell rounded-full p-4">
          <BrandLogo
            imageAlt="RasaLanka cooking logo"
            size="lg"
            showWordmark={false}
            src="/rasalanka-logo.svg"
          />
        </div>
        <h1
          className="mt-7 text-[2.35rem] font-semibold leading-tight tracking-tight"
          id="splash-title"
        >
          RasaLanka
        </h1>
        <p className="mt-3 flex max-w-72 items-center justify-center gap-2 text-sm leading-6 text-white/75">
          <Sparkles
            aria-hidden="true"
            className="shrink-0 text-sage"
            size={15}
          />
          Discover Sri Lankan Recipes From Your Ingredients.
        </p>
      </motion.section>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30vh] min-h-[210px] overflow-hidden"
      >
        <div className="splash-food-bg absolute inset-0" />
        <img
          alt=""
          className="absolute -bottom-14 left-1/2 h-[240px] w-[240px] -translate-x-1/2 rounded-full object-cover shadow-elevated"
          src={dhalCurryImage}
        />
        <img
          alt=""
          className="absolute bottom-5 left-2 h-[110px] w-[110px] rounded-full border-4 border-[#315b48] object-cover"
          src={redLentilsImage}
        />
        <img
          alt=""
          className="absolute bottom-6 right-2 h-[110px] w-[110px] rounded-full border-4 border-[#315b48] object-cover"
          src={coconutMilkImage}
        />
      </div>

      <div className="splash-loading absolute left-1/2 top-[77%] z-10 w-40 -translate-x-1/2 -translate-y-1/2">
        <LoadingIndicator />
      </div>
    </main>
  )
}
