import { useQuery } from '@tanstack/react-query'
import { categoryService } from '../services/management'

export function CategorySelect({
  value,
  onChange,
  error,
}: {
  value: number | null
  onChange: (id: number | null, name: string) => void
  error?: string
}) {
  const { data = [] } = useQuery({ queryKey: ['adminCategories'], queryFn: categoryService.list })

  return (
    <div className="mb-4">
      <label className="mb-1 block text-sm font-medium text-foreground" htmlFor="recipe-category">
        Category *
      </label>
      <select
        className="flex h-11 w-full rounded-control border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        id="recipe-category"
        onChange={(e) => {
          const id = Number(e.target.value) || null
          onChange(id, data.find((c) => c.id === id)?.name ?? '')
        }}
        required
        value={value ?? ''}
      >
        <option value="">Choose a category</option>
        {data.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}
