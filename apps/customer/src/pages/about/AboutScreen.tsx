import { GraduationCap, UserRound } from 'lucide-react'
import { BrandLogo } from '../../components/BrandLogo'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { useNavigateBack } from '../../hooks/useNavigateBack'

export function AboutScreen() {
  const goBack = useNavigateBack('/profile')

  return (
    <MobileScreen width="narrow" aria-labelledby="about-title" className="pb-12">
      <ScreenHeader className="pt-[52px]" onBack={goBack} showBackLabel />

      <h1 className="sr-only" id="about-title">
        About
      </h1>

      <div className="lg:mx-auto lg:max-w-2xl">
        <div className="mt-[91px] flex flex-col items-center text-center">
          <BrandLogo
            className="justify-center [&_.brand-wordmark]:-ml-[38px] [&_.brand-wordmark]:translate-y-[21px] [&_.brand-wordmark]:text-[1.75rem]"
            imageAlt="RasaLanka logo"
            size="lg"
            showWordmark
            src="/rasalanka-logo.svg"
          />
          <span aria-hidden="true" className="sr-only">
            AI-powered recipe recommendation for Sri Lankan cuisine.
          </span>
          <p className="mt-[17px] max-w-[300px] text-[13px] leading-[1.55] text-secondary-text">
            Sri Lankan recipe discovery from the ingredients you have. Recipes
            come from the RasaLanka catalogue. Automatic ingredient recognition
            is not available in the app yet.
          </p>
        </div>

        <section className="mt-[75px]" aria-labelledby="research-title">
          <h2
            className="font-display text-[1.35rem] font-semibold"
            id="research-title"
          >
            Research Project
          </h2>
          <p className="mt-[19px] max-w-[240px] font-display text-[1.1rem] leading-[1.5] text-dark-text">
            Multi-Ingredient Image Recognition and Deep Learning for Sri Lankan
            Cuisine.
          </p>
          <span aria-hidden="true" className="sr-only">
            RasaLanka Deep Learning
          </span>
        </section>

        <section className="mt-[79px]" aria-labelledby="developer-title">
          <p className="eyebrow-label uppercase" id="developer-title">
            Developed by
          </p>
          <div className="mt-[24px] flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-green text-white">
              <UserRound aria-hidden="true" size={19} />
            </span>
            <div>
              <p className="font-display text-[1.05rem] font-semibold leading-tight">
                Sahan Nimnaka
              </p>
              <p className="mt-[14px] flex items-center gap-1 text-[13px] text-secondary-text">
                <GraduationCap aria-hidden="true" size={14} />
                APIIT University
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="credits-title" className="mt-14">
          <p className="eyebrow-label uppercase" id="credits-title">
            Photo credits
          </p>
          <p className="mt-3 text-[13px] leading-[1.6] text-secondary-text">
            Dish and ingredient photos come from Wikimedia Commons and are used
            under their Creative Commons licences. Dish photos are
            representative of the dish type and may not show the exact recipe.
          </p>
          <ul className="mt-3 grid gap-2 text-[13px] font-semibold">
            <li>
              <a className="text-terracotta underline" href="/images/recipes/CREDITS.md" rel="noreferrer" target="_blank">
                Dish photo credits
              </a>
            </li>
            <li>
              <a className="text-terracotta underline" href="/images/ingredients/CREDITS.md" rel="noreferrer" target="_blank">
                Ingredient photo credits
              </a>
            </li>
          </ul>
        </section>
      </div>
    </MobileScreen>
  )
}
