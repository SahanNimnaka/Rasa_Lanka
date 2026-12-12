import type { RecipeMediaViewModel } from '../../services/mappers/recipeMappers'
import { VideoOff } from 'lucide-react'
import { Card } from '../ui/Card'
import { BACKEND_URL } from '../../services/api'
import { recipeImageForName } from '../../utils/recipePresentation'

export interface RecipeMediaPanelProps {
  recipeName: string
  media: RecipeMediaViewModel[]
}

function mediaUrl(storageKey: string | null, externalUrl: string | null): string | null {
  if (externalUrl) {
    return externalUrl
  }
  if (storageKey) {
    return `${BACKEND_URL}/storage/${storageKey}`
  }
  return null
}

export function RecipeMediaPanel({ recipeName, media }: RecipeMediaPanelProps) {
  const videoMedia = media.filter((item) => item.mediaType === 'video' && mediaUrl(item.storageKey, item.externalUrl))
  const imageMedia = media.filter((item) => item.mediaType === 'image' && mediaUrl(item.storageKey, item.externalUrl))
  const representativeImage = recipeImageForName(recipeName)

  if (media.length === 0) {
    return (
      <Card className="mt-5 flex flex-col items-center px-4 py-10 text-center">
        {representativeImage && (
          <img
            alt=""
            src={representativeImage}
            className="h-40 w-40 rounded-full object-cover"
          />
        )}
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

  return (
    <section className="mt-5" aria-label={`${recipeName} cooking media`}>
      {videoMedia.length > 0 && (
        <>
          {videoMedia.map((item) => (
            <Card key={item.id} className="mt-3">
              <h3 className="font-display text-sm font-semibold text-dark-text mb-2">
                {item.title ?? 'Cooking video'}
              </h3>
              <video
                controls
                className="w-full h-auto rounded-card bg-white"
                poster={
                  (imageMedia.length > 0
                    ? mediaUrl(imageMedia[0].storageKey, imageMedia[0].externalUrl)
                    : null) ?? undefined
                }
              >
                <source src={mediaUrl(item.storageKey, item.externalUrl)!} />
                {item.altText && <track kind="captions" label={item.altText} />}
                Your browser does not support the video tag.
              </video>
            </Card>
          ))}
        </>
      )}

      {videoMedia.length === 0 && imageMedia.length > 0 && (
        <Card className="mt-3 flex flex-col items-center px-4 py-10 text-center">
          {imageMedia[0] && mediaUrl(imageMedia[0].storageKey, imageMedia[0].externalUrl) && (
            <img
              alt=""
              src={mediaUrl(imageMedia[0].storageKey, imageMedia[0].externalUrl) ?? undefined}
              className="h-40 w-40 rounded-full object-cover"
            />
          )}
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-warm-cream text-fresh-green">
            <VideoOff aria-hidden="true" size={26} />
          </span>
          <h3 className="mt-4 text-base font-bold">Step-by-step images</h3>
          <p className="mt-2 max-w-[300px] text-sm leading-6 text-muted">
            {imageMedia.length} image(s) are available for {recipeName}. Use the
            written instructions to cook this recipe.
          </p>
        </Card>
      )}
    </section>
  )
}
