import type { IngredientDto } from '../../types/apiIngredients'

export interface IngredientViewModel {
  id: string
  name: string
  description: string | null
  status: string | null
  imageUrl: string | null
}

export function mapIngredient(dto: IngredientDto): IngredientViewModel {
  return {
    id: String(dto.id),
    name: dto.canonical_name?.trim() || 'Unnamed ingredient',
    description: dto.description ?? null,
    status: dto.status ?? null,
    imageUrl: dto.image_url?.trim() || null,
  }
}
