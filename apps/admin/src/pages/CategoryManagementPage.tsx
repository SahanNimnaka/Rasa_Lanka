import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { categoryService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'

export function CategoryManagementPage() {
  const [search, setSearch] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['categories', search],
    queryFn: () =>
      categoryService.list({ search: search || undefined }),
  })

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <LoadingIndicator label="Loading categories..." />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-destructive">Failed to load categories.</p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </Card>
    )
  }

  const categories = data?.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Categories</h1>
        <p className="mt-0.5 text-sm text-muted">
          Recipe categories used for catalogue organisation. Category display
          order and descriptions can be updated here.
        </p>
      </div>

      <div className="relative w-full sm:w-96">
        <Input
          label="Search categories"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search..."
        />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border">
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Name
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Slug
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Sort order
                </th>
                <th className="pb-3 text-left text-sm font-medium text-muted">
                  Description
                </th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr
                  key={category.id}
                  className="border-b border-light-border hover:bg-accent/50 transition-colors"
                >
                  <td className="py-4 font-medium text-foreground">
                    {category.name}
                  </td>
                  <td className="py-4 text-muted">{category.slug}</td>
                  <td className="py-4 text-muted text-center">
                    {category.sort_order}
                  </td>
                  <td className="py-4 text-muted">
                    {category.description ?? '—'}
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted">
                    No categories found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h3 className="font-medium text-foreground mb-4">
          Category display order
        </h3>
        <p className="text-sm text-muted">
          Categories are listed in sort order. To reorder categories, update
          the sort_order field via the API.
        </p>
      </Card>
    </div>
  )
}
