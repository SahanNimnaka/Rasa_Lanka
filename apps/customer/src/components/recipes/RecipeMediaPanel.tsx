import { useState } from 'react'
import { ExternalLink, Images, VideoOff } from 'lucide-react'
import type { RecipeMediaViewModel } from '../../services/mappers/recipeMappers'
import { recipeImageForName } from '../../utils/recipePresentation'
import { Card } from '../ui/Card'

export interface RecipeMediaPanelProps {
  recipeName: string
  media: RecipeMediaViewModel[]
}

type PlayableMedia = RecipeMediaViewModel & { url: string }

function hasUrl(item: RecipeMediaViewModel): item is PlayableMedia {
  return Boolean(item.url)
}

function RecipeVideo({ item, poster }: { item: PlayableMedia; poster?: string }) {
  const [failed, setFailed] = useState(false)

  return (
    <Card className="mt-3">
      <h3 className="mb-2 font-display text-sm font-semibold text-dark-text">
        {item.title ?? 'Cooking video'}
      </h3>
      {failed ? (
        <div className="rounded-card bg-sage p-5 text-center">
          <p className="text-sm leading-6 text-dark-text">
            This video cannot be played here.
          </p>
          <a
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-terracotta underline"
            href={item.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            Open the video in a new tab
            <ExternalLink aria-hidden="true" size={15} />
          </a>
        </div>
      ) : (
        <video
          className="h-auto w-full rounded-card bg-white"
          controls
          onError={() => setFailed(true)}
          poster={poster}
          preload="metadata"
        >
          {/* An unplayable <source> reports its error on itself, not on <video>. */}
          <source onError={() => setFailed(true)} src={item.url} />
          Your browser does not support the video tag.
        </video>
      )}
    </Card>
  )
}

export function RecipeMediaPanel({ recipeName, media }: RecipeMediaPanelProps) {
  const [failedImageIds, setFailedImageIds] = useState<string[]>([])
  const playable = media.filter(hasUrl)
  const videos = playable.filter((item) => item.mediaType === 'video')
  const images = playable.filter(
    (item) => item.mediaType === 'image' && !failedImageIds.includes(item.id),
  )

  if (videos.length === 0 && images.length === 0) {
    const representativeImage = recipeImageForName(recipeName)

    return (
      <Card className="mt-5 flex flex-col items-center px-4 py-10 text-center">
        {representativeImage && (
          <img
            alt=""
            className="mb-4 h-40 w-40 rounded-full object-cover"
            src={representativeImage}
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
    <section aria-label={`${recipeName} cooking media`} className="mt-5">
      {videos.map((item) => (
        <RecipeVideo item={item} key={item.id} poster={images[0]?.url} />
      ))}

      {images.length > 0 && (
        <Card className="mt-3">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold">
            <Images aria-hidden="true" className="text-forest-green" size={18} />
            Step-by-step images
          </h3>
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
            {images.map((item, index) => (
              <li key={item.id}>
                <img
                  alt={item.altText ?? item.title ?? `${recipeName}, photo ${index + 1}`}
                  className="aspect-4/3 w-full rounded-card bg-sage object-cover"
                  loading="lazy"
                  onError={() => setFailedImageIds((ids) => [...ids, item.id])}
                  src={item.url}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  )
}
