import { useState } from 'react'
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { recipeService } from '../services'
import { categoryService, recipeAdminService } from '../services/management'
import { toFormErrors } from '../services/api'
import { Archive, ArchiveRestore, Eye, EyeOff, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Thumb } from '../components/ui/ImageUpload'
import { Pagination } from '../components/ui/Pagination'
import type { Recipe } from '../types/admin'
import { Badge } from '../components/ui/Badge'
import { PageHeader } from '../components/ui/PageHeader'
import { humanize, statusTone } from '../utils/format'
import { PUBLICATION_STATUS_OPTIONS } from '../types/admin'

const CONTROL =
  'h-10 w-full rounded-control border border-input bg-white px-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40'

/** The API's default page is 15; show more per page, with page controls. */
const PAGE_SIZE = 25

export function RecipeListingPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const { data: categories = [] } = useQuery({ queryKey: ['adminCategories'], queryFn: categoryService.list })
  const [publicationStatus, setPublicationStatus] = useState<'draft' | 'published' | 'unpublished' | 'archived' | ''>('')
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null)
  const [dialogAction, setDialogAction] = useState<'archive' | 'restore' | 'delete' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['recipes', search, category, publicationStatus, page],
    queryFn: () =>
      recipeService.list({
        search: search || undefined,
        category: category || undefined,
        publication_status: publicationStatus || undefined,
        page,
        per_page: PAGE_SIZE,
      }),
    // Keep the table (and the search box's focus) while the next page loads.
    placeholderData: keepPreviousData,
  })

  const archiveMutation = useMutation({
    mutationFn: (id: number) => recipeService.archive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      setSelectedRecipe(null)
      setDialogAction(null)
    },
  })

  const restoreMutation = useMutation({
    mutationFn: (id: number) => recipeService.restore(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      setSelectedRecipe(null)
      setDialogAction(null)
    },
  })

  const statusMutation = useMutation({
    mutationFn: (recipe: Recipe) =>
      recipe.publication_status === 'published' ? recipeService.unpublish(recipe.id) : recipeService.publish(recipe.id),
    onSuccess: (_data, recipe) => {
      setNotice(`${recipe.display_title || recipe.source_title} ${recipe.publication_status === 'published' ? 'is now hidden from customers' : 'is now live for customers'}.`)
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] })
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not change the status.'))[0]),
  })

  const deleteMutation = useMutation({
    mutationFn: (recipe: Recipe) => recipeAdminService.deletePermanently(recipe.id, recipe.publication_status === 'archived'),
    onSuccess: () => {
      setNotice('Recipe deleted permanently.')
      queryClient.invalidateQueries({ queryKey: ['recipes'] })
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] })
      setSelectedRecipe(null)
      setDialogAction(null)
    },
    onError: (err) => setNotice(Object.values(toFormErrors(err, 'Could not delete the recipe.'))[0]),
  })

  const handleArchive = () => {
    if (selectedRecipe?.id) {
      archiveMutation.mutate(selectedRecipe.id)
    }
  }

  const handleRestore = () => {
    if (selectedRecipe?.id) {
      restoreMutation.mutate(selectedRecipe.id)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading recipes..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load recipes.</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  const recipes = data?.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Link to="/recipes/create">
            <Button variant="primary">
              <Plus className="mr-1.5 h-4 w-4" />
              Create recipe
            </Button>
          </Link>
        }
        subtitle="Manage recipes and content"
        title="Recipes"
      />

      {notice && (
        <div className="rounded-control border border-light-border bg-accent px-4 py-2 text-sm">{notice}</div>
      )}

      <Card className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-3">
        <label className="relative w-full sm:max-w-sm">
          <span className="sr-only">Search by title</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            className={`${CONTROL} pl-9`}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search recipes by title…"
            type="search"
            value={search}
          />
        </label>
        <select
          aria-label="Category"
          className={`${CONTROL} sm:w-48`}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
          value={category}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Status"
          className={`${CONTROL} sm:w-44`}
          onChange={(e) => {
            setPublicationStatus(e.target.value as 'draft' | 'published' | 'unpublished' | 'archived' | '')
            setPage(1)
          }}
          value={publicationStatus}
        >
          <option value="">All statuses</option>
          {PUBLICATION_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {data?.pagination && (
          <p className="text-sm whitespace-nowrap text-muted sm:ml-auto">
            {data.pagination.total} {data.pagination.total === 1 ? 'recipe' : 'recipes'}
          </p>
        )}
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border text-xs font-medium tracking-wide text-muted uppercase">
                <th className="pb-3 text-left font-medium">Title</th>
                <th className="pb-3 text-left font-medium">Category</th>
                <th className="pb-3 text-left font-medium">Status</th>
                <th className="pb-3 text-left font-medium">Updated</th>
                <th className="pb-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recipes.map((recipe) => (
                <tr
                  key={recipe.id}
                  className="border-b border-light-border hover:bg-accent/50 transition-colors"
                >
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <Link aria-hidden tabIndex={-1} title="Add or change photos on the Edit page" to={`/recipes/${recipe.id}/edit`}>
                        <Thumb alt="" className="h-12 w-12" src={recipe.image_url} />
                      </Link>
                      <Link
                        to={`/recipes/${recipe.id}`}
                        className="font-medium text-foreground hover:text-terracotta"
                      >
                        {recipe.display_title || recipe.source_title}
                      </Link>
                    </div>
                  </td>
                  <td className="py-4 text-sm text-muted">
                    {recipe.category?.name || recipe.source_category_label}
                  </td>
                  <td className="py-4">
                    <Badge tone={statusTone(recipe.publication_status)}>
                      {humanize(recipe.publication_status)}
                    </Badge>
                  </td>
                  <td className="py-4 text-sm whitespace-nowrap text-muted">
                    {new Date(recipe.updated_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex justify-end gap-1">
                      <Link aria-label={`View ${recipe.source_title}`} className="rounded-control p-2 text-muted hover:bg-accent hover:text-foreground" title="View" to={`/recipes/${recipe.id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link aria-label={`Edit ${recipe.source_title}`} className="rounded-control p-2 text-muted hover:bg-accent hover:text-foreground" title="Edit" to={`/recipes/${recipe.id}/edit`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                      {recipe.publication_status !== 'archived' && (
                        <button
                          aria-label={recipe.publication_status === 'published' ? `Unpublish ${recipe.source_title}` : `Publish ${recipe.source_title}`}
                          className="rounded-control p-2 hover:bg-accent disabled:opacity-50"
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate(recipe)}
                          title={recipe.publication_status === 'published' ? 'Unpublish' : 'Publish'}
                          type="button"
                        >
                          {recipe.publication_status === 'published' ? <EyeOff className="h-4 w-4 text-warning" /> : <Send className="h-4 w-4 text-success" />}
                        </button>
                      )}
                      <button
                        aria-label={recipe.publication_status === 'archived' ? `Restore ${recipe.source_title}` : `Archive ${recipe.source_title}`}
                        className="rounded-control p-2 hover:bg-accent"
                        onClick={() => {
                          setSelectedRecipe(recipe)
                          setDialogAction(recipe.publication_status === 'archived' ? 'restore' : 'archive')
                        }}
                        title={recipe.publication_status === 'archived' ? 'Restore' : 'Archive'}
                        type="button"
                      >
                        {recipe.publication_status === 'archived' ? <ArchiveRestore className="h-4 w-4 text-leaf" /> : <Archive className="h-4 w-4 text-muted" />}
                      </button>
                      <button
                        aria-label={`Delete ${recipe.source_title}`}
                        className="rounded-control p-2 hover:bg-destructive/10"
                        onClick={() => {
                          setSelectedRecipe(recipe)
                          setDialogAction('delete')
                        }}
                        title="Delete permanently"
                        type="button"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {recipes.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted">
                    No recipes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination onPage={setPage} pagination={data?.pagination} />
      </Card>

      <ConfirmDialog
        isOpen={!!selectedRecipe && !!dialogAction}
        onClose={() => {
          setSelectedRecipe(null)
          setDialogAction(null)
        }}
        onConfirm={
          dialogAction === 'delete'
            ? () => selectedRecipe && deleteMutation.mutate(selectedRecipe)
            : dialogAction === 'archive'
              ? handleArchive
              : handleRestore
        }
        title={
          dialogAction === 'delete' ? 'Delete recipe permanently?' : dialogAction === 'archive' ? 'Archive Recipe' : 'Restore Recipe'
        }
        description={
          dialogAction === 'delete'
            ? `This permanently deletes "${selectedRecipe?.display_title || selectedRecipe?.source_title}" with its ingredients, steps, photos and customers' saves. It cannot be undone. Use Archive if you only want to hide it.`
            : dialogAction === 'archive'
              ? `Are you sure you want to archive "${selectedRecipe?.display_title || selectedRecipe?.source_title}"? It will no longer appear in public listings.`
              : `Are you sure you want to restore "${selectedRecipe?.display_title || selectedRecipe?.source_title}"? It will be set to draft status.`
        }
        confirmLabel={
          dialogAction === 'delete' ? 'Delete permanently' : dialogAction === 'archive' ? 'Archive Recipe' : 'Restore Recipe'
        }
        cancelLabel="Cancel"
        confirmVariant={dialogAction === 'restore' ? 'primary' : 'danger'}
      />
    </div>
  )
}
