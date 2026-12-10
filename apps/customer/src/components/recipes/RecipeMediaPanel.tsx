import { VideoOff } from 'lucide-react'
import { Card } from '../ui/Card'

export interface RecipeMediaPanelProps {
  recipeName: string
}

/**
 * Recipe videos. The admin API manages recipe media, but the public recipe
 * endpoints do not expose published media yet, so there is nothing the
 * customer app can lawfully play. This panel states that plainly.
 */
export function RecipeMediaPanel({ recipeName }: RecipeMediaPanelProps) {
  return (
    <Card className="mt-5 flex flex-col items-center px-4 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-warm-cream text-fresh-green">
        <VideoOff aria-hidden="true" size={26} />
      </span>
      <h3 className="mt-4 text-base font-bold">Video not available yet</h3>
      <p className="mt-2 max-w-[300px] text-sm leading-6 text-muted">
        Cooking videos for {recipeName} are not published to the app yet. Use
        the written instructions to cook this recipe.
      </p>
    </Card>
  )
}
