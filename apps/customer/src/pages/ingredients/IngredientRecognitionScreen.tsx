import { useDeferredValue, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Info, Search, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useCookingFlow } from '../../context/cookingFlowStore'
import { IngredientRow } from '../../components/ingredients/IngredientRow'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { useIngredients } from '../../hooks/queries/useIngredients'
import type { IngredientViewModel } from '../../services/mappers/ingredientMappers'
import { parseApiId } from '../../services/queries/queryKeys'
import { ingredientImageFor } from '../../utils/ingredientImages'
import {
  getRecognitionProvider,
  RECOGNITION_UNAVAILABLE_NOTICE,
  type RecognitionResult,
} from '../../services/recognitionService'
import type {
  IngredientRecognitionState,
  SelectedIngredient,
} from '../../types/ingredients'

const CATALOGUE_PAGE_SIZE = 10

function toCatalogueSelection(
  ingredient: IngredientViewModel,
): SelectedIngredient | null {
  const numericId = parseApiId(ingredient.id)
  return numericId === null
    ? null
    : { id: String(numericId), name: ingredient.name, source: 'catalogue' }
}

/**
 * Ingredient identification (Screen 10). Recognition is deferred, so the
 * customer selects ingredients from the Laravel catalogue. If a real
 * recognition provider is registered, its suggestions are shown for the
 * customer to confirm or correct; nothing is ever pre-selected silently.
 */
export function IngredientRecognitionScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = useNavigateBack('/ingredients/upload')
  const flow = useCookingFlow()
  const image = (location.state as IngredientRecognitionState | null)?.image
  const provider = getRecognitionProvider()

  const [selected, setSelected] = useState<SelectedIngredient[]>(() =>
    flow.ingredients
      .filter((ingredient) => parseApiId(ingredient.id) !== null)
      .map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        source: 'catalogue',
      })),
  )
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search.trim())
  const [page, setPage] = useState(1)

  const recognition = useQuery<RecognitionResult>({
    queryKey: ['rasalanka', 'recognition', provider.id, image?.dataUrl ?? null],
    queryFn: ({ signal }) =>
      image
        ? provider.recognize(image, signal)
        : Promise.resolve({
            status: 'unavailable',
            reason: RECOGNITION_UNAVAILABLE_NOTICE,
          }),
    enabled: provider.isAvailable && image !== undefined,
    retry: false,
    staleTime: Infinity,
  })

  const catalogueQuery = useIngredients({
    page,
    per_page: CATALOGUE_PAGE_SIZE,
    ...(deferredSearch ? { search: deferredSearch } : {}),
  })

  const selectedIds = useMemo(
    () => new Set(selected.map((ingredient) => ingredient.id)),
    [selected],
  )

  function setIngredientSelected(
    ingredient: SelectedIngredient,
    isSelected: boolean,
  ) {
    setSelected((current) => {
      if (!isSelected) {
        return current.filter((item) => item.id !== ingredient.id)
      }
      return current.some((item) => item.id === ingredient.id)
        ? current
        : [...current, ingredient]
    })
  }

  function handleConfirm() {
    if (selected.length === 0) {
      return
    }
    flow.setIngredients(selected)
    navigate('/ingredients/quantities', { state: { ingredients: selected } })
  }

  const suggestions =
    recognition.data?.status === 'completed' ? recognition.data.suggestions : []
  const pagination = catalogueQuery.data?.pagination
  const lastPage = pagination?.last_page ?? 1

  return (
    <MobileScreen aria-labelledby="recognition-title">
      <ScreenHeader className="pt-[54px]" onBack={goBack} />

      <section className="lg:mx-auto lg:max-w-5xl">
        <h1
          className="font-display text-[1.7rem] leading-tight md:text-4xl"
          id="recognition-title"
        >
          Your Ingredients
        </h1>

        {image?.dataUrl && (
          <figure className="relative mt-5 h-[160px] overflow-hidden rounded-card border border-light-border bg-warm-cream">
            <img
              alt="Your ingredient photo"
              className="h-full w-full object-cover"
              src={image.serverUrl ?? image.dataUrl}
            />
            {!provider.isAvailable && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-white/90 px-3 py-2 text-[11px] font-bold text-dark-text">
                Photo kept for your reference only — not analysed
              </figcaption>
            )}
          </figure>
        )}

        {!provider.isAvailable && (
          <div
            className="mt-4 flex gap-3 rounded-card border border-forest-green/15 bg-sage/60 p-3 text-xs leading-5 text-ink"
            role="note"
          >
            <Info aria-hidden="true" className="mt-0.5 shrink-0 text-forest-green" size={16} />
            <p>{RECOGNITION_UNAVAILABLE_NOTICE}</p>
          </div>
        )}

        {provider.isAvailable && image && (
          <section aria-labelledby="suggestions-title" className="mt-5">
            <h2 className="font-display text-base font-semibold" id="suggestions-title">
              Recognition suggestions
            </h2>
            {recognition.isPending ? (
              <div className="mt-3">
                <LoadingIndicator label="Analysing your photo..." />
              </div>
            ) : recognition.isError ? (
              <p className="mt-2 text-sm text-chilli-red" role="alert">
                Recognition failed. Select your ingredients manually below.
              </p>
            ) : recognition.data?.status === 'unavailable' ? (
              <p className="mt-2 text-sm text-muted">{recognition.data.reason}</p>
            ) : suggestions.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No ingredients were recognised. Select them manually below.
              </p>
            ) : (
              <div className="mt-3 grid gap-3">
                <p className="text-xs text-muted">
                  Suggestions from the photo can be wrong. Tick only the ones
                  you really have.
                </p>
                {suggestions.map((suggestion) => {
                  const id = parseApiId(suggestion.ingredientId)
                  const suggestionImage = ingredientImageFor(suggestion.label)
                  return id === null ? (
                    <div
                      className="flex items-center justify-between gap-3 rounded-card border border-dashed border-forest-green/20 p-3 text-sm"
                      key={suggestion.label}
                    >
                      <span className="flex items-center gap-2">
                        {suggestionImage && (
                          <img
                            alt=""
                            src={suggestionImage}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        )}
                        {suggestion.label}{' '}
                        <span className="text-xs text-muted">
                          (not in catalogue{suggestion.uncertain ? ', not sure' : ''})
                        </span>
                      </span>
                      <Button
                        onClick={() => {
                          setSearch(suggestion.label)
                          setPage(1)
                        }}
                        size="sm"
                        variant="secondary"
                      >
                        Find match
                      </Button>
                    </div>
                  ) : (
                    <IngredientRow
                      confidenceLabel={
                        suggestion.uncertain
                          ? 'Not sure, please check'
                          : 'Recognition confidence'
                      }
                      ingredient={{
                        id: String(id),
                        name: suggestion.label,
                        source: 'recognition',
                        ...(suggestion.confidence === null
                          ? {}
                          : { confidence: suggestion.confidence }),
                      }}
                      key={`${suggestion.label}-${id}`}
                      onToggle={(_, isSelected) =>
                        setIngredientSelected(
                          { id: String(id), name: suggestion.label, source: 'catalogue' },
                          isSelected,
                        )
                      }
                      selected={selectedIds.has(String(id))}
                    />
                  )
                })}
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="selected-title" className="mt-6">
          <h2 className="font-display text-base font-semibold" id="selected-title">
            Selected ({selected.length})
          </h2>
          {selected.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No ingredients selected yet. Search the catalogue below.
            </p>
          ) : (
            <ul aria-label="Selected ingredients" className="mt-3 flex flex-wrap gap-2">
              {selected.map((ingredient) => (
                <li key={ingredient.id}>
                  <button
                    aria-label={`Remove ${ingredient.name}`}
                    className="flex min-h-9 items-center gap-1.5 rounded-full bg-forest-green px-3 text-xs font-semibold text-white"
                    onClick={() => setIngredientSelected(ingredient, false)}
                    type="button"
                  >
                    {ingredient.name}
                    <X aria-hidden="true" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="catalogue-title"
          className="mt-6 rounded-card border border-forest-green/15 p-3"
        >
          <h2 className="text-sm font-bold" id="catalogue-title">
            Ingredient catalogue
          </h2>
          <div className="mt-3">
            <Input
              endAdornment={<Search aria-hidden="true" className="text-muted" size={18} />}
              label="Search ingredients"
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="e.g. lentils, coconut, onion"
              value={search}
            />
          </div>

          <div aria-busy={catalogueQuery.isFetching} className="mt-4 grid gap-2 md:grid-cols-2 md:gap-3">
            {catalogueQuery.isPending ? (
              <LoadingIndicator label="Loading ingredients..." />
            ) : catalogueQuery.isError ? (
              <div className="rounded-xl border border-chilli-red/20 p-3 text-center">
                <p className="text-sm font-bold">Ingredient catalogue unavailable.</p>
                <p className="mt-1 text-xs text-muted">{catalogueQuery.error.message}</p>
                <Button
                  className="mt-2"
                  onClick={() => void catalogueQuery.refetch()}
                  size="sm"
                >
                  Try again
                </Button>
              </div>
            ) : (catalogueQuery.data?.data.length ?? 0) === 0 ? (
              <p className="rounded-xl border border-dashed border-forest-green/20 p-4 text-center text-sm text-muted">
                {deferredSearch
                  ? 'No ingredients match this search.'
                  : 'The ingredient catalogue is empty.'}
              </p>
            ) : (
              catalogueQuery.data?.data.map((ingredient) => {
                const selection = toCatalogueSelection(ingredient)
                if (!selection) {
                  return null
                }
                return (
                  <IngredientRow
                    imageUrl={ingredient.imageUrl}
                    ingredient={selection}
                    key={selection.id}
                    onToggle={(_, isSelected) =>
                      setIngredientSelected(selection, isSelected)
                    }
                    selected={selectedIds.has(selection.id)}
                  />
                )
              })
            )}
          </div>

          {lastPage > 1 && (
            <nav
              aria-label="Ingredient catalogue pages"
              className="mt-3 flex items-center justify-between gap-2"
            >
              <Button
                disabled={page <= 1 || catalogueQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                size="sm"
                variant="secondary"
              >
                Previous
              </Button>
              <span className="text-xs text-muted">
                Page {pagination?.current_page ?? page} of {lastPage}
              </span>
              <Button
                disabled={page >= lastPage || catalogueQuery.isFetching}
                onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
                size="sm"
                variant="secondary"
              >
                Next
              </Button>
            </nav>
          )}
        </section>

        <div className="md:sticky md:bottom-4 md:z-20 md:mt-6 md:flex md:items-center md:justify-between md:gap-6 md:rounded-card md:border md:border-light-border md:bg-white/95 md:px-5 md:py-3 md:shadow-elevated md:backdrop-blur">
          <p className="hidden text-sm font-semibold text-forest-green md:block">
            {selected.length === 0
              ? 'Nothing selected yet'
              : `${selected.length} ingredient${selected.length === 1 ? '' : 's'} selected`}
          </p>
          <Button
            className="mt-6 h-12 w-full text-sm md:mt-0 md:w-auto md:px-8"
            disabled={selected.length === 0}
            onClick={handleConfirm}
            size="lg"
          >
            Confirm &amp; Continue
          </Button>
        </div>
        {selected.length === 0 && (
          <p className="mt-2 text-center text-xs text-muted md:hidden">
            Select at least one ingredient to continue.
          </p>
        )}
      </section>
    </MobileScreen>
  )
}
