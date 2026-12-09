import { useState } from 'react'
import { Clock3, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { WireframeImagePlaceholder } from '../../components/ui/WireframeImagePlaceholder'
import { useAppState } from '../../context/appStateStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useClearRecipeHistory, useRecipeHistory } from '../../hooks/queries'
import { formatViewedAt } from '../../services/appStateService'
import { parseApiId } from '../../services/queries/queryKeys'
import { recipeImageForName } from '../../utils/recipePresentation'

export function HistoryScreen() {
  const navigate = useNavigate()
  const goBack = useNavigateBack('/home')
  const { clearHistory } = useAppState()
  const historyQuery = useRecipeHistory()
  const { mutateAsync: clearHistoryApi, isPending: isClearing } =
    useClearRecipeHistory()
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [status, setStatus] = useState('')

  const items = historyQuery.data?.pages.flatMap((page) => page.data) ?? []

  async function handleClearHistory() {
    try {
      await clearHistoryApi()
      clearHistory()
      setShowConfirmation(false)
      setStatus('History cleared.')
    } catch {
      setStatus('Could not clear history. Please try again.')
    }
  }

  return (
    <MobileScreen aria-labelledby="history-title" className="pb-12">
      <ScreenHeader className="pt-[50px]" onBack={goBack} />

      <h1
        className="mt-[5px] font-display text-[1.75rem] leading-tight"
        id="history-title"
      >
        History
      </h1>

      <section aria-labelledby="recently-viewed-title" className="mt-[40px]">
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
            <LoadingIndicator label="Loading recipe history..." />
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
              onClick={() => navigate('/recipes/recommendations')}
              size="sm"
            >
              Find recipes
            </Button>
          </div>
        ) : (
          <div className="mt-[14px] grid gap-[14px] md:grid-cols-2 md:gap-5">
            {items.map((item) => {
              const recipeId = parseApiId(item.recipeId)
              const image = recipeImageForName(item.recipe.name)
              return (
                <button
                  className="paper-panel flex w-full items-center gap-4 rounded-card px-2.5 py-4 text-left shadow-card transition-colors hover:border-sage-dark"
                  key={item.id}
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
                      <WireframeImagePlaceholder className="h-[88px] w-[88px]" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[15px] font-semibold text-dark-text">
                      {item.recipe.name}
                    </span>
                    <span className="mt-[16px] flex items-center gap-1 text-xs text-secondary-text">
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

      <div className="mt-[106px]">
        {!showConfirmation ? (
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
            role="alertdialog"
          >
            <h2 className="font-display text-base font-semibold">
              Delete all history?
            </h2>
            <p className="mt-2 text-sm leading-6 text-secondary-text">
              This removes every recipe from your saved history.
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
