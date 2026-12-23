import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { recipeService, recipeMediaService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import type { Recipe, RecipeFormInput } from '../types/admin'
import { CategorySelect } from '../components/CategorySelect'
import { InstructionsEditor } from '../components/InstructionsEditor'
import { PUBLICATION_STATUS_OPTIONS, QUANTITY_KIND_OPTIONS } from '../types/admin'
import { BACKEND_URL, toFormErrors } from '../services/api'

const DEFAULT_INGREDIENT: RecipeFormInput['ingredients'][number] = {
  ingredient_id: null,
  source_order: 1,
  source_ingredient_name: '',
  source_ingredient_category: null,
  source_is_main_ingredient: false,
  original_quantity_text: null,
  original_unit_text: null,
  quantity_kind: 'unspecified',
  quantity_value: null,
  quantity_upper_bound: null,
  parsed_unit_id: null,
  preparation_note: null,
  source_required_label: null,
  source_notes: null,
}

export function RecipeEditPage() {
  const { id } = useParams<{ id: string }>()
  const recipeId = parseInt(id!, 10)
  const navigate = useNavigate()

  const { data: recipeData, isLoading: recipeLoading, error: recipeError } = useQuery({
    queryKey: ['recipe', recipeId],
    queryFn: () => recipeService.get(recipeId),
    enabled: !!recipeId,
  })

  const recipe = recipeData?.data

  if (recipeLoading || (!recipe && !recipeError)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading recipe..." />
      </div>
    )
  }

  if (recipeError || !recipe) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Recipe not found.</p>
        <Button variant="secondary" onClick={() => navigate('/recipes')}>
          Back to Recipes
        </Button>
      </Card>
    )
  }

  // Keyed by id so the form state starts from the loaded recipe.
  return <RecipeEditForm key={recipe.id} recipe={recipe} />
}

function RecipeEditForm({ recipe }: { recipe: Recipe }) {
  const recipeId = recipe.id
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [openDeleteDialog, setOpenDeleteDialog] = useState<{ index: number } | null>(null)
  const [deleteMediaId, setDeleteMediaId] = useState<number | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imageInputKey, setImageInputKey] = useState(0)
  const [videoUrl, setVideoUrl] = useState('')
  const [videoTitle, setVideoTitle] = useState('')
  const [videoDescription, setVideoDescription] = useState('')

  const mediaQuery = useQuery({
    queryKey: ['recipe-media', recipeId],
    queryFn: () => recipeMediaService.list(recipeId),
    enabled: !!recipeId,
  })

  const media = mediaQuery.data ?? []
  const images = media.filter((m) => m.media_type === 'image')
  const videos = media.filter((m) => m.media_type === 'video')

  const [sourceTitle, setSourceTitle] = useState(recipe.source_title ?? '')
  const [sourceCategoryLabel, setSourceCategoryLabel] = useState(recipe.source_category_label ?? '')
  const [categoryId, setCategoryId] = useState<number | null>(recipe.category?.id ?? null)
  const [displayTitle, setDisplayTitle] = useState(recipe.display_title ?? '')
  const [originLabel, setOriginLabel] = useState(recipe.origin_label ?? '')
  const [sourceDescription, setSourceDescription] = useState(recipe.source_description ?? '')
  const [displayDescription, setDisplayDescription] = useState(recipe.display_description ?? '')
  const [baseServings, setBaseServings] = useState<number | null>(recipe.base_servings ?? null)
  const [yieldBasis, setYieldBasis] = useState<string | null>(recipe.yield_basis ?? null)
  const [publicationStatus, setPublicationStatus] = useState<string | null>(recipe.publication_status ?? null)
  const [ingredients, setIngredients] = useState<RecipeFormInput['ingredients']>(
    recipe.ingredients.map((ing) => ({
      ingredient_id: ing.ingredient_id,
      source_order: ing.source_order,
      source_ingredient_name: ing.source_ingredient_name,
      source_ingredient_category: ing.source_ingredient_category,
      source_is_main_ingredient: ing.source_is_main_ingredient ?? undefined,
      original_quantity_text: ing.original_quantity_text,
      original_unit_text: ing.original_unit_text,
      quantity_kind: ing.quantity_kind,
      quantity_value: ing.quantity_value,
      quantity_upper_bound: ing.quantity_upper_bound,
      parsed_unit_id: ing.parsed_unit?.id ?? null,
      preparation_note: ing.preparation_note,
      source_required_label: ing.source_required_label,
      source_notes: ing.source_notes,
    })) ?? [DEFAULT_INGREDIENT],
  )

  const updateMutation = useMutation({
    mutationFn: async (payload: RecipeFormInput) => {
      const updated = await recipeService.update(recipeId, payload)
      // Status changes go through the publish/unpublish/archive endpoints.
      if (publicationStatus && publicationStatus !== recipe.publication_status) {
        if (publicationStatus === 'published') return recipeService.publish(recipeId)
        if (publicationStatus === 'unpublished') return recipeService.unpublish(recipeId)
        if (publicationStatus === 'archived') {
          await recipeService.archive(recipeId)
          return recipeService.get(recipeId)
        }
      }
      return updated
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['recipe', recipeId] })
      navigate(`/recipes/${data.data.id}`)
    },
  })

  const uploadImageMutation = useMutation({
    mutationFn: async () => {
      if (!imageFile) throw new Error('No image selected')
      return recipeMediaService.uploadImage(recipeId, imageFile, {})
    },
    onSuccess: () => {
      mediaQuery.refetch()
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      setImageFile(null)
      setImageInputKey((key) => key + 1)
      setUploadingImage(false)
    },
  })

  const addVideoMutation = useMutation({
    mutationFn: () =>
      recipeMediaService.addVideo(recipeId, {
        external_url: videoUrl,
        title: videoTitle || undefined,
        description: videoDescription || undefined,
      }),
    onSuccess: () => {
      mediaQuery.refetch()
      setVideoUrl('')
      setVideoTitle('')
      setVideoDescription('')
    },
  })

  const updateMediaMutation = useMutation({
    mutationFn: ({ mediaId, payload }: { mediaId: number; payload: { title?: string; description?: string; alt_text?: string; sort_order?: number; status?: string } }) =>
      recipeMediaService.update(recipeId, mediaId, payload),
    onSuccess: () => {
      mediaQuery.refetch()
    },
  })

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

  const addIngredient = useCallback(() => {
    setIngredients((prev) => [
      ...prev,
      { ...DEFAULT_INGREDIENT, source_order: prev.length + 1 },
    ])
  }, [])

  const updateIngredient = useCallback((index: number, field: keyof RecipeFormInput['ingredients'][number], value: unknown) => {
    setIngredients((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }, [])

  const removeIngredient = useCallback((index: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index))
    setOpenDeleteDialog(null)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setIsLoading(true)

    try {
      const payload: RecipeFormInput = {
        source_title: sourceTitle,
        source_category_label: sourceCategoryLabel,
        category_id: categoryId!,
        display_title: displayTitle || undefined,
        origin_label: originLabel || undefined,
        source_description: sourceDescription || undefined,
        display_description: displayDescription || undefined,
        base_servings: baseServings,
        yield_basis: yieldBasis,
        ingredients: ingredients
          // Blank rows (no name, no linked ingredient) are left out.
          .filter((ing) => (ing.source_ingredient_name ?? '').trim() !== '' || ing.ingredient_id !== null)
          .map((ing, idx) => ({
          ...ing,
          source_order: ing.source_order ?? idx + 1,
        })),
      }

      await updateMutation.mutateAsync(payload)
    } catch (err) {
      setErrors(toFormErrors(err, 'Failed to update recipe.'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    setImageFile(file)
  }

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imageFile) return
    setUploadingImage(true)
    try {
      await uploadImageMutation.mutateAsync()
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...toFormErrors(err, 'Failed to upload image.') }))
    } finally {
      setUploadingImage(false)
    }
  }

  const handleAddVideo = async () => {
    if (!videoUrl.trim()) {
      setErrors((prev) => ({ ...prev, video_url: 'Enter a video URL.' }))
      return
    }
    try {
      await addVideoMutation.mutateAsync()
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...toFormErrors(err, 'Failed to add video.') }))
    }
  }

  const makeCover = async (id: number) => {
    const order = [id, ...images.map((m) => m.id).filter((other) => other !== id)]
    await recipeMediaService.reorder(
      recipeId,
      order.map((mediaId, index) => ({ id: mediaId, sort_order: index })),
    )
    await mediaQuery.refetch()
    queryClient.invalidateQueries({ queryKey: ['recipes'] })
  }

  const handleDeleteMedia = (id: number) => {
    setDeleteMediaId(id)
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Saving changes..." />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Edit recipe</h1>
          <p className="mt-0.5 text-sm text-muted">Update recipe details and ingredients</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(`/recipes/${recipe.id}`)}>
            View
          </Button>
          <Button variant="secondary" onClick={() => navigate('/recipes')}>
            Back to List
          </Button>
        </div>
      </div>

      {errors._form && (
        <div className="p-3 rounded-control bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          {errors._form}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Recipe Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Source Title *"
              value={sourceTitle}
              onChange={(e) => setSourceTitle(e.target.value)}
              error={errors.source_title}
              required
            />
            <Input
              label="Source Category Label *"
              value={sourceCategoryLabel}
              onChange={(e) => setSourceCategoryLabel(e.target.value)}
              error={errors.source_category_label}
              required
            />
            <CategorySelect
              value={categoryId}
              onChange={(id, name) => {
                setCategoryId(id)
                if (!sourceCategoryLabel) setSourceCategoryLabel(name)
              }}
              error={errors.category_id}
            />
            <Input
              label="Display Title"
              value={displayTitle}
              onChange={(e) => setDisplayTitle(e.target.value)}
              error={errors.display_title}
            />
            <Input
              label="Origin Label"
              value={originLabel}
              onChange={(e) => setOriginLabel(e.target.value)}
              error={errors.origin_label}
            />
            <Input
              label="Base Servings"
              type="number"
              value={baseServings ?? ''}
              onChange={(e) => setBaseServings(parseFloat(e.target.value) || null)}
              error={errors.base_servings}
            />
              <select
              value={yieldBasis ?? ''}
              onChange={(e) => setYieldBasis(e.target.value || null)}
              className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Yield Basis</option>
              <option value="unknown">Unknown</option>
              <option value="source_stated">Source Stated</option>
              <option value="assumed">Assumed</option>
              <option value="interpreted">Interpreted</option>
              <option value="conflicting">Conflicting</option>
            </select>
              <select
              value={publicationStatus ?? ''}
              onChange={(e) => setPublicationStatus(e.target.value || null)}
              className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Publication Status</option>
              {PUBLICATION_STATUS_OPTIONS.filter((opt) => opt.value !== 'draft' || recipe.publication_status === 'draft').map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <Input
            label="Source Description"
            value={sourceDescription}
            onChange={(e) => setSourceDescription(e.target.value)}
            error={errors.source_description}
          />
          <Input
            label="Display Description"
            value={displayDescription}
            onChange={(e) => setDisplayDescription(e.target.value)}
            error={errors.display_description}
          />
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Ingredients</h2>
          <p className="text-muted text-sm mb-4">
            Manage ingredients with quantities. Original quantity wording is preserved exactly as entered.
          </p>
          <div className="space-y-3">
            {ingredients.map((ingredient, index) => (
              <div key={index} className="border border-light-border rounded-control p-4 bg-background">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-medium text-muted">Ingredient {index + 1}</span>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setOpenDeleteDialog({ index })}
                  >
                    Remove
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Ingredient Name"
                    value={ingredient.source_ingredient_name ?? ''}
                    onChange={(e) => updateIngredient(index, 'source_ingredient_name', e.target.value)}
                  />
                  <Input
                    label="Ingredient ID"
                    type="number"
                    value={ingredient.ingredient_id ?? ''}
                    onChange={(e) => updateIngredient(index, 'ingredient_id', parseInt(e.target.value) || null)}
                  />
                  <Input
                    label="Original Quantity Text"
                    value={ingredient.original_quantity_text ?? ''}
                    onChange={(e) => updateIngredient(index, 'original_quantity_text', e.target.value)}
                  />
                  <Input
                    label="Original Unit Text"
                    value={ingredient.original_unit_text ?? ''}
                    onChange={(e) => updateIngredient(index, 'original_unit_text', e.target.value)}
                  />
                  <select
                    value={ingredient.quantity_kind ?? ''}
                    onChange={(e) => updateIngredient(index, 'quantity_kind', e.target.value)}
                    className="flex h-11 w-full rounded-control border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Quantity Kind</option>
                    {QUANTITY_KIND_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <Input
                    label="Quantity Value"
                    type="number"
                    value={ingredient.quantity_value ?? ''}
                    onChange={(e) => updateIngredient(index, 'quantity_value', parseFloat(e.target.value) || null)}
                  />
                  <Input
                    label="Quantity Upper Bound"
                    type="number"
                    value={ingredient.quantity_upper_bound ?? ''}
                    onChange={(e) => updateIngredient(index, 'quantity_upper_bound', parseFloat(e.target.value) || null)}
                  />
                </div>
                <Input
                  label="Preparation Note"
                  value={ingredient.preparation_note ?? ''}
                  onChange={(e) => updateIngredient(index, 'preparation_note', e.target.value)}
                />
                <Input
                  label="Source Notes"
                  value={ingredient.source_notes ?? ''}
                  onChange={(e) => updateIngredient(index, 'source_notes', e.target.value)}
                />
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={addIngredient}>
              + Add Ingredient
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-foreground mb-4">Media</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="border-2 border-dashed border-light-border rounded-control p-6 text-center hover:border-terracotta/50 transition-colors">
              <label className="block mb-4 text-sm font-medium text-foreground">
                Upload Recipe Photo
              </label>
              <p className="mb-3 text-xs text-muted">
                The first photo is the cover customers see. JPG, PNG, WebP or GIF, up to 5 MB.
              </p>
              <input
                key={imageInputKey}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageChange}
                className="block w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-control file:border-0 file:text-sm file:font-semibold file:bg-terracotta file:text-white hover:file:bg-terracotta/90"
              />
              {imageFile && (
                <p className="mt-2 text-xs text-muted">
                  {imageFile.name} ({Math.round(imageFile.size / 1024)} KB)
                </p>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={handleUploadImage}
                disabled={uploadingImage || !imageFile}
                className="w-full mt-4"
              >
                {uploadingImage ? 'Uploading...' : 'Upload Image'}
              </Button>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Add Video</h3>
              <div className="space-y-3">
                <Input
                  label="Video URL * (YouTube, Vimeo, etc.)"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  error={errors.video_url}
                />
                <Input
                  label="Video Title"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                />
                <Input
                  label="Description"
                  value={videoDescription}
                  onChange={(e) => setVideoDescription(e.target.value)}
                />
                <Button variant="secondary" size="sm" onClick={handleAddVideo} className="w-auto">
                  Add Video
                </Button>
              </div>
            </div>
          </div>

          {(images.length > 0 || videos.length > 0) && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Existing Media</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {images.map((img, index) => (
                  <div
                    key={img.id}
                    className="relative border border-light-border rounded-control p-4 bg-background"
                  >
                    {index === 0 && (
                      <span className="absolute left-6 top-6 rounded-full bg-leaf px-2 py-0.5 text-xs font-semibold text-white shadow">
                        Cover photo
                      </span>
                    )}
                    {img.storage_key ? (
                      <img
                        src={img.url ?? `${BACKEND_URL}/api/v1/media/${img.storage_key}`}
                        alt={img.alt_text || img.title || 'Recipe image'}
                        className="w-full h-32 object-cover rounded-control mb-3"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-32 bg-muted flex items-center justify-center rounded-control mb-3">
                        <span className="text-xs text-muted">No preview</span>
                      </div>
                    )}
                    <Input
                      defaultValue={img.alt_text ?? ''}
                      id={`alt-${img.id}`}
                      label="Photo description (for screen readers)"
                      onBlur={(e) => {
                        if (e.target.value !== (img.alt_text ?? '')) {
                          void updateMediaMutation.mutateAsync({
                            mediaId: img.id,
                            payload: { alt_text: e.target.value },
                          })
                        }
                      }}
                    />
                    <div className="flex gap-2">
                      {index > 0 && (
                        <Button size="sm" variant="secondary" onClick={() => void makeCover(img.id)}>
                          Make cover
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteMedia(img.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
                {videos.map((vid) => (
                  <div
                    key={vid.id}
                    className="border border-light-border rounded-control p-4 bg-background"
                  >
                    <div className="w-full h-32 bg-muted flex items-center justify-center rounded-control mb-3">
                      <span className="text-xs text-muted">📹 Video</span>
                    </div>
                    <Input
                      defaultValue={vid.title ?? ''}
                      id={`video-title-${vid.id}`}
                      label="Title"
                      onBlur={(e) => {
                        if (e.target.value !== (vid.title ?? '')) {
                          void updateMediaMutation.mutateAsync({
                            mediaId: vid.id,
                            payload: { title: e.target.value },
                          })
                        }
                      }}
                    />
                    <Input
                      defaultValue={vid.description ?? ''}
                      id={`video-description-${vid.id}`}
                      label="Description"
                      onBlur={(e) => {
                        if (e.target.value !== (vid.description ?? '')) {
                          void updateMediaMutation.mutateAsync({
                            mediaId: vid.id,
                            payload: { description: e.target.value },
                          })
                        }
                      }}
                    />
                    <p className="text-xs text-muted mb-3">
                      {vid.external_url || vid.provider_reference}
                    </p>
                    <div className="flex gap-2">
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
                        onClick={() => handleDeleteMedia(vid.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={() => navigate(`/recipes/${recipe.id}`)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={updateMutation.isPending}
            className="w-auto"
          >
            {updateMutation.isPending ? 'Updating...' : 'Save Changes'}
          </Button>
        </div>
      </form>

      <InstructionsEditor instructions={recipe.instructions} recipeId={recipe.id} />

      <ConfirmDialog
        isOpen={!!openDeleteDialog}
        onClose={() => setOpenDeleteDialog(null)}
        onConfirm={() => {
          if (openDeleteDialog !== null) {
            removeIngredient(openDeleteDialog.index)
          }
        }}
        title="Remove Ingredient"
        description="Are you sure you want to remove this ingredient?"
        confirmLabel="Remove"
        cancelLabel="Cancel"
        confirmVariant="danger"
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
