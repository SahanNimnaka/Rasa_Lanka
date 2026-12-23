import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { recipeService, recipeMediaService } from '../services'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { cn } from '../utils/cn'
import { BACKEND_URL } from '../services/api'

export function RecipeDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const recipeId = parseInt(id!, 10)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [publishAction, setPublishAction] = useState<'publish' | 'unpublish' | 'archive' | 'restore' | null>(null)
  const [deleteMediaId, setDeleteMediaId] = useState<number | null>(null)

  const { data: recipeData, isLoading, error } = useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: () => recipeService.get(recipeId),
    enabled: !!recipeId,
  })

  const recipe = recipeData?.data

  const mediaQuery = useQuery({
    queryKey: ['recipe-media', recipeId],
    queryFn: () => recipeMediaService.list(recipeId),
    enabled: !!recipeId,
  })

  const media = mediaQuery.data ?? []
  const images = media.filter((m) => m.media_type === 'image')
  const videos = media.filter((m) => m.media_type === 'video')

  const deleteMediaMutation = useMutation({
    mutationFn: () => {
      if (deleteMediaId === null) throw new Error('No media selected for deletion')
      return recipeMediaService.remove(recipeId, deleteMediaId)
    },
    onSuccess: () => {
      mediaQuery.refetch()
      setDeleteMediaId(null)
    },
  })

  const publishMutation = useMutation({
    mutationFn: () => recipeService.publish(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] })
      setPublishAction(null)
    },
  })

  const unpublishMutation = useMutation({
    mutationFn: () => recipeService.unpublish(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] })
      setPublishAction(null)
    },
  })

  const archiveMutation = useMutation({
    mutationFn: () => recipeService.archive(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      setPublishAction(null)
      navigate('/recipes')
    },
  })

  const restoreMutation = useMutation({
    mutationFn: () => recipeService.restore(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] })
      setPublishAction(null)
    },
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading recipe..." />
      </div>
    )
  }

  if (error || !recipe) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Recipe not found.</p>
        <Button variant="secondary" onClick={() => navigate('/recipes')}>
          Back to Recipes
        </Button>
      </Card>
    )
  }

  const STATUS_BADGE_STYLES: Record<string, string> = {
    draft: 'bg-warning/10 text-warning border-warning/20',
    published: 'bg-success/10 text-success border-success/20',
    unpublished: 'bg-muted/10 text-muted border-muted/20',
    archived: 'bg-destructive/10 text-destructive border-destructive/20',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {recipe.display_title || recipe.source_title}
          </h1>
          <p className="mt-0.5 text-sm text-muted">Recipe #{recipe.id}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/recipes">
            <Button variant="ghost">Back to List</Button>
          </Link>
          <Link to={`/recipes/${recipe.id}/edit`}>
            <Button variant="secondary">Edit</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Recipe Information</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-muted">Source Title</dt>
              <dd className="text-foreground">{recipe.source_title}</dd>
            </div>
            {recipe.display_title && (
              <div className="flex justify-between">
                <dt className="text-muted">Display Title</dt>
                <dd className="text-foreground">{recipe.display_title}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Category</dt>
              <dd className="text-foreground">
                {recipe.category?.name || recipe.source_category_label}
              </dd>
            </div>
            {recipe.origin_label && (
              <div className="flex justify-between">
                <dt className="text-muted">Origin Label</dt>
                <dd className="text-foreground">{recipe.origin_label}</dd>
              </div>
            )}
            {recipe.base_servings && (
              <div className="flex justify-between">
                <dt className="text-muted">Base Servings</dt>
                <dd className="text-foreground">{recipe.base_servings}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Validation Status</dt>
              <dd className="text-foreground text-sm">{recipe.validation_status}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Publication Status</dt>
              <dd
                className={cn(
                  'text-xs font-medium border rounded-control px-2 py-1',
                  STATUS_BADGE_STYLES[recipe.publication_status] ||
                    'border-muted text-muted',
                )}
              >
                {recipe.publication_status}
              </dd>
            </div>
            {recipe.published_at && (
              <div className="flex justify-between">
                <dt className="text-muted">Published At</dt>
                <dd className="text-foreground text-sm">
                  {new Date(recipe.published_at).toLocaleString()}
                </dd>
              </div>
            )}
            {recipe.archived_at && (
              <div className="flex justify-between">
                <dt className="text-muted">Archived At</dt>
                <dd className="text-foreground text-sm">
                  {new Date(recipe.archived_at).toLocaleString()}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Publication Actions</h2>
          {recipe.publication_status === 'draft' || recipe.publication_status === 'unpublished' ? (
            <>
              <p className="text-muted mb-4">
                Publishing this recipe will make it visible in public customer listings.
              </p>
              <Button
                variant="primary"
                onClick={() => setPublishAction('publish')}
                disabled={publishAction === 'publish'}
                className="w-full"
              >
                {publishAction === 'publish' ? 'Publishing...' : 'Publish Recipe'}
              </Button>
            </>
          ) : recipe.publication_status === 'published' ? (
            <>
              <p className="text-muted mb-4">
                Unpublishing this recipe will remove it from public customer listings.
              </p>
              <Button
                variant="secondary"
                onClick={() => setPublishAction('unpublish')}
                disabled={publishAction === 'unpublish'}
                className="w-full"
              >
                {publishAction === 'unpublish' ? 'Unpublishing...' : 'Unpublish Recipe'}
              </Button>
            </>
          ) : recipe.publication_status === 'archived' ? (
            <>
              <p className="text-muted mb-4">
                Restoring this recipe will set it back to draft status.
              </p>
              <Button
                variant="primary"
                onClick={() => setPublishAction('restore')}
                disabled={publishAction === 'restore'}
                className="w-full"
              >
                {publishAction === 'restore' ? 'Restoring...' : 'Restore Recipe'}
              </Button>
            </>
          ) : null}

          {recipe.publication_status !== 'archived' && (
            <Button
              variant="danger"
              onClick={() => setPublishAction('archive')}
              disabled={publishAction === 'archive'}
              className="w-full mt-3"
            >
              {publishAction === 'archive' ? 'Archiving...' : 'Archive Recipe'}
            </Button>
          )}
        </Card>
      </div>

      {recipe.ingredients.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Ingredients</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-border">
                  <th className="pb-3 text-left text-sm font-medium text-muted">Name</th>
                  <th className="pb-3 text-left text-sm font-medium text-muted">Quantity</th>
                  <th className="pb-3 text-left text-sm font-medium text-muted">Unit</th>
                  <th className="pb-3 text-right text-sm font-medium text-muted">Order</th>
                </tr>
              </thead>
              <tbody>
                {recipe.ingredients.map((ing) => (
                  <tr key={ing.id} className="border-b border-light-border">
                    <td className="py-3">
                      {ing.source_ingredient_name}
                      {ing.ingredient && (
                        <span className="text-xs text-muted ml-2">({ing.ingredient.canonical_name})</span>
                      )}
                    </td>
                    <td className="py-3 text-muted">
                      {ing.original_quantity_text || ing.quantity_value?.toString() || '-'}
                    </td>
                    <td className="py-3 text-muted">
                      {ing.original_unit_text || '-'}
                    </td>
                    <td className="py-3 text-right text-muted">{ing.source_order}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {recipe.instructions.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Cooking Instructions</h2>
          <div className="space-y-3">
            {recipe.instructions.map((inst, idx) => (
              <div key={idx} className="flex gap-3 py-3 border-b border-light-border last:border-0">
                <span className="text-muted font-medium w-8">{inst.source_order}</span>
                <p className="text-muted">
                  {inst.display_text || inst.source_text}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(images.length > 0 || videos.length > 0) && (
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Media</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((img) => (
              <div key={img.id} className="border border-light-border rounded-control p-3 bg-background">
                {img.storage_key ? (
                  <img
                    src={img.url ?? `${BACKEND_URL}/api/v1/media/${img.storage_key}`}
                    alt={img.alt_text || img.title || 'Recipe image'}
                    className="w-full h-40 object-cover rounded-control mb-2"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-40 bg-muted flex items-center justify-center rounded-control">
                    <span className="text-xs text-muted">No preview available</span>
                  </div>
                )}
                <h3 className="text-sm font-medium text-foreground mb-1">{img.title || 'Untitled Image'}</h3>
                {img.description && (
                  <p className="text-xs text-muted mb-2">{img.description}</p>
                )}
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
  const url = img.storage_key
    ? img.url ?? `${BACKEND_URL}/api/v1/media/${img.storage_key}`
    : img.external_url
  if (url) window.open(url, '_blank')
}}
                  >
                    Open
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteMediaId(img.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            {videos.map((vid) => (
              <div key={vid.id} className="border border-light-border rounded-control p-3 bg-background">
                <div className="w-full h-40 bg-muted flex items-center justify-center rounded-control mb-2">
                  <span className="text-xs text-muted">📹 Video</span>
                </div>
                <h3 className="text-sm font-medium text-foreground mb-1">{vid.title || 'Untitled Video'}</h3>
                {vid.description && (
                  <p className="text-xs text-muted mb-2">{vid.description}</p>
                )}
                <p className="text-xs text-muted mb-2">
                  {vid.external_url || vid.provider_reference}
                </p>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
  if (vid.external_url) window.open(vid.external_url, '_blank')
}}
                  >
                    Open
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteMediaId(vid.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={!!publishAction}
        onClose={() => setPublishAction(null)}
        onConfirm={() => {
          if (publishAction === 'publish') publishMutation.mutate()
          if (publishAction === 'unpublish') unpublishMutation.mutate()
          if (publishAction === 'archive') archiveMutation.mutate()
          if (publishAction === 'restore') restoreMutation.mutate()
        }}
        title={
          publishAction === 'publish'
            ? 'Publish Recipe'
            : publishAction === 'unpublish'
              ? 'Unpublish Recipe'
              : publishAction === 'archive'
                ? 'Archive Recipe'
                : 'Restore Recipe'
        }
        description={
          publishAction === 'publish'
            ? `Are you sure you want to publish "${recipe.display_title || recipe.source_title}"? It will be visible in public customer listings.`
            : publishAction === 'unpublish'
              ? `Are you sure you want to unpublish "${recipe.display_title || recipe.source_title}"? It will be removed from public customer listings.`
              : publishAction === 'archive'
                ? `Are you sure you want to archive "${recipe.display_title || recipe.source_title}"? It will no longer appear in any listings.`
                : `Are you sure you want to restore "${recipe.display_title || recipe.source_title}"? It will be set to draft status.`
        }
        confirmLabel={
          publishAction === 'publish'
            ? 'Publish Recipe'
            : publishAction === 'unpublish'
              ? 'Unpublish Recipe'
              : publishAction === 'archive'
                ? 'Archive Recipe'
                : 'Restore Recipe'
        }
        cancelLabel="Cancel"
        confirmVariant={
          publishAction === 'archive' ? 'danger' : 'primary'
        }
      />

      <ConfirmDialog
        isOpen={deleteMediaId !== null}
        onClose={() => setDeleteMediaId(null)}
        onConfirm={() => {
          if (deleteMediaId !== null) {
            deleteMediaMutation.mutate()
          }
        }}
        title="Delete Media"
        description="Are you sure you want to delete this media item? The file will be removed from storage."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        confirmVariant="danger"
      />
    </div>
  )
}
