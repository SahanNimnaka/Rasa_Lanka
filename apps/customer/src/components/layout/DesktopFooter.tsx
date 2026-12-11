import { Link } from 'react-router-dom'
import { BrandLogo } from '../BrandLogo'

const YEAR = new Date().getFullYear()

const links = [
  { label: 'Find recipes', to: '/search' },
  { label: 'Scan ingredients', to: '/ingredients/upload' },
  { label: 'Saved recipes', to: '/saved' },
  { label: 'About', to: '/about' },
] as const

/** Site footer, shown on tablets and computers only. */
export function DesktopFooter() {
  return (
    <footer className="desktop-footer relative z-10 mt-auto hidden border-t border-light-border md:block">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-6 px-8 py-8 lg:px-10">
        <div>
          <BrandLogo imageAlt="" size="sm" src="/rasalanka-logo.svg" />
          <p className="mt-2 max-w-xs text-xs leading-5 text-secondary-text">
            Sri Lankan recipes from the ingredients you already have.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-secondary-text">
            {links.map((link) => (
              <li key={link.to}>
                <Link className="hover:text-forest-green" to={link.to}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="w-full text-xs text-muted lg:w-auto">© {YEAR} RasaLanka</p>
      </div>
    </footer>
  )
}
