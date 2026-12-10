import { ExternalLink, FileText } from 'lucide-react'
import { Card } from '../ui/Card'
import type { RecipeSourceViewModel } from '../../services/mappers/recipeMappers'

export interface RecipeSourceListProps {
  sources: RecipeSourceViewModel[]
}

function safeUrl(url: string | null): string | null {
  if (!url) {
    return null
  }
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

export function RecipeSourceList({ sources }: RecipeSourceListProps) {
  if (sources.length === 0) {
    return (
      <Card className="text-sm text-muted">No recipe sources are listed.</Card>
    )
  }

  return (
    <ul className="grid gap-3">
      {sources.map((source) => {
        const href = safeUrl(source.url)
        const title = source.title ?? 'Untitled source'
        return (
          <li key={source.id}>
            <Card className="flex items-start gap-3 rounded-2xl p-4">
              <FileText aria-hidden="true" className="mt-0.5 shrink-0 text-forest-green" size={18} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-ink">{title}</p>
                {href && (
                  <a
                    className="mt-1 inline-flex items-center gap-1 break-all text-xs font-semibold text-terracotta underline underline-offset-2"
                    href={href}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    View source
                    <ExternalLink aria-hidden="true" size={12} />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </div>
            </Card>
          </li>
        )
      })}
    </ul>
  )
}
