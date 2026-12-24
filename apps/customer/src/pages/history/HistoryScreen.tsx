import { useState } from 'react'
import { Clock3, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { RecipeRowsSkeleton } from '../../components/ui/Skeleton'
import { WireframeImagePlaceholder } from '../../components/ui/WireframeImagePlaceholder'
import { useToast } from '../../context/toastStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useClearRecipeHistory, useRecipeHistory } from '../../hooks/queries'
import { formatViewedAt } from '../../services/appStateService'
import { parseApiId } from '../../services/queries/queryKeys'
import { recipeImage } from '../../utils/recipePresentation'

export function HistoryScreen() {
  const navigate = useNavigate()
  const goBack = useNavigateBack('/home')
  const { notify } = useToast()
  const historyQuery = useRecipeHistory()
  const { mutateAsync: clearHistoryApi, isPending: isClearing } =
    useClearRecipeHistory()
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [status, setStatus] = useState('')

  const items = historyQuery.data?.pages.flatMap((page) => page.data) ?? []

  async function handleClearHistory() {
    try {
      await clearHistoryApi()
      setShowConfirmation(false)
      setStatus('History cleared.')
      notify('Your recipe history has been cleared.', 'success')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Please try again.'
      setStatus(`Could not clear history. ${message}`)
      notify(`Could not clear history. ${message}`, 'error')
    }
  }

  return (
    <MobileScreen aria-labelledby="history-title" className="pb-12">
      <ScreenHeader onBack={goBack} />

      <h1
        className="mt-4 font-display text-[1.9rem] leading-tight font-semibold md:mt-2 md:text-4xl"
        id="history-title"
      >
        History
      </h1>

      <section aria-labelledby="recently-viewed-title" className="mt-8">
        <h2
          className="font-display text-[1.05rem] font-semibold"
          id="recently-viewed-title"
        >
          Recently Viewed
        </h2>
        <p className="mt-[6px] text-[13px] leading-5 text-secondary-text">
          Recipes you explored recently.
        </p>

        {historyQuery.isPending && items.length === 0 ? (
          <div className="mt-8">
            <RecipeRowsSkeleton
              className="md:grid-cols-2 md:gap-5"
              count={4}
              label="Loading recipe history..."
            />
          </div>
        ) : historyQuery.isError && items.length === 0 ? (
          <div className="paper-panel mt-8 rounded-card p-6 text-center">
            <h3 className="font-display text-base font-semibold">
              History could not load
            </h3>
            <p className="mt-2 text-sm leading-6 text-secondary-text">
              {historyQuery.error.message}
            </p>
            <Button
              className="mt-4"
              onClick={() => void historyQuery.refetch()}
              size="sm"
            >
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="paper-panel mt-8 rounded-card p-6 text-center">
            <h3 className="font-display text-base font-semibold">
              Your history is empty
            </h3>
            <p className="mt-2 text-sm leading-6 text-secondary-text">
              Open a recipe to add it to this list.
            </p>
            <Button
              className="mt-4"
              onClick={() => navigate('/search')}
              size="sm"
            >
              Find recipes
            </Button>
          </div>
        ) : (
          <div className="stagger-children mt-[14px] grid grid-cols-1 gap-[14px] md:grid-cols-2 md:gap-5">
            {items.map((item) => {
              const recipeId = parseApiId(item.recipeId)
              const image = recipeImage(item.recipe)
              return (
                <button
                  className="paper-panel flex w-full min-w-0 items-center gap-4 rounded-card p-2.5 text-left shadow-card transition-colors hover:border-sage-dark"
                  key={item.recipeId}
                  onClick={() => {
                    if (recipeId !== null) {
                      navigate(`/recipes/${recipeId}`)
                    }
                  }}
                  type="button"
                >
                  <span className="h-[88px] w-[88px] shrink-0 overflow-hidden rounded-lg bg-sage">
                    {image ? (
                      <img
                        alt=""
                        aria-hidden="true"
                        className="h-full w-full object-cover"
                        src={image}
                      />
                    ) : (
                      <WireframeImagePlaceholder className="h-[88px] w-[88px]" decorative />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-display text-[15px] leading-snug font-semibold text-dark-text">
                      {item.recipe.name}
                    </span>
                    {item.recipe.category && (
                      <span className="mt-1 block text-xs text-secondary-text">
                        {item.recipe.category.name}
                      </span>
                    )}
                    <span className="mt-[10px] flex items-center gap-1 text-xs text-secondary-text">
                      <Clock3 aria-hidden="true" size={13} />
                      {formatViewedAt(item.viewedAt)}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {historyQuery.hasNextPage && (
          <div className="mt-6 flex justify-center">
            <Button
              disabled={historyQuery.isFetchingNextPage}
              onClick={() => void historyQuery.fetchNextPage()}
              size="sm"
              variant="secondary"
            >
              {historyQuery.isFetchingNextPage
                ? 'Loading more...'
                : 'Load more'}
            </Button>
          </div>
        )}
      </section>

      <div className="mt-10">
        {items.length === 0 ? null : !showConfirmation ? (
          <Button
            className="h-[46px] w-full text-sm"
            disabled={isClearing}
            onClick={() => setShowConfirmation(true)}
            size="lg"
            variant="secondary"
          >
            <Trash2 aria-hidden="true" size={17} />
            Delete History
          </Button>
        ) : (
          <Card
            className="rounded-card border-chilli-red/40 bg-chilli-red/5 shadow-none"
            aria-describedby="delete-history-description"
            aria-labelledby="delete-history-title"
            role="alertdialog"
          >
            <h2
              className="font-display text-base font-semibold"
              id="delete-history-title"
            >
              Delete all history?
            </h2>
            <p
              className="mt-2 text-sm leading-6 text-secondary-text"
              id="delete-history-description"
            >
              This permanently removes every recipe from your viewing history.
              Saved recipes are not affected.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                onClick={() => setShowConfirmation(false)}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                disabled={isClearing}
                onClick={() => void handleClearHistory()}
                variant="danger"
              >
                {isClearing ? 'Clearing...' : 'Clear history'}
              </Button>
            </div>
          </Card>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {status}
      </p>
    </MobileScreen>
  )
}
