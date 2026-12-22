import { BrandLogo } from '../BrandLogo'

const PHOTOS = [
  { src: '/images/recipes/chicken.jpg', className: 'col-span-2 row-span-2' },
  { src: '/images/recipes/pol-sambol.jpg', className: '' },
  { src: '/images/recipes/dhal-curry.jpg', className: '' },
] as const

/**
 * A strip of dish photos with the logo overlapping it, for the sign-in and
 * sign-up screens: it shows what the app is for before asking for details.
 */
export function AuthHero() {
  return (
    <div aria-hidden="true" className="relative mb-12 pt-4 md:mx-auto md:max-w-xl">
      <div className="grid h-40 grid-cols-3 grid-rows-2 gap-2 overflow-hidden rounded-[26px] md:h-48">
        {PHOTOS.map(({ src, className }) => (
          <img
            alt=""
            className={`h-full w-full object-cover ${className}`}
            key={src}
            src={src}
          />
        ))}
      </div>
      <div className="absolute -bottom-9 left-5 rounded-full bg-warm-cream p-1.5 shadow-elevated">
        <BrandLogo
          imageAlt=""
          showWordmark={false}
          size="lg"
          src="/rasalanka-logo.svg"
        />
      </div>
    </div>
  )
}
