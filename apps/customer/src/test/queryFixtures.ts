import type {
  ApiEnvelope,
  LaravelPaginatedResponse,
  LaravelResourceResponse,
  PaginatedApiEnvelope,
} from '../types/api'
import type { IngredientDto } from '../types/apiIngredients'
import type { NutritionDto } from '../types/apiNutrition'
import type {
  RecipeCategoryDto,
  RecipeDetailDto,
  RecipeSummaryDto,
} from '../types/apiRecipes'
import type {
  RecipeHistoryEntryDto,
  SavedRecipeDto,
} from '../types/apiUserRecipes'

/**
 * Fixtures mirror the real Laravel responses (verified against the running
 * API and `api/app/Http/Resources`). Recipe values are test data only.
 */

/** `ApiResponse::item()` envelope. */
export function itemEnvelope<T>(data: T): ApiEnvelope<T> {
  return { success: true, data, meta: { api_version: 'v1' } }
}

/** `JsonResource` wrapper (`GET /recipes/{id}`, `GET /categories`). */
export function resourceEnvelope<T>(data: T): LaravelResourceResponse<T> {
  return { data }
}

interface PageOptions {
  currentPage?: number
  lastPage?: number
  perPage?: number
  total?: number
  path?: string
}

/** `ApiResponse::paginated()` envelope (saved recipes, history). */
export function paginatedEnvelope<T>(
  data: T[],
  options: PageOptions = {},
): PaginatedApiEnvelope<T> {
  const currentPage = options.currentPage ?? 1
  const lastPage = options.lastPage ?? 1
  const path = options.path ?? 'http://localhost/api/v1/saved-recipes'
  return {
    success: true,
    data,
    links: {
      first: `${path}?page=1`,
      last: `${path}?page=${lastPage}`,
      prev: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null,
      next: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null,
    },
    meta: {
      api_version: 'v1',
      pagination: {
        current_page: currentPage,
        per_page: options.perPage ?? 15,
        total: options.total ?? data.length,
        last_page: lastPage,
        from: data.length > 0 ? 1 : null,
        to: data.length > 0 ? data.length : null,
      },
    },
  }
}

/** Laravel `JsonResource::collection($paginator)` shape (`GET /recipes`). */
export function laravelPage<T>(
  data: T[],
  options: PageOptions = {},
): LaravelPaginatedResponse<T> {
  const currentPage = options.currentPage ?? 1
  const lastPage = options.lastPage ?? 1
  const path = options.path ?? 'http://localhost/api/v1/recipes'
  return {
    data,
    links: {
      first: `${path}?page=1`,
      last: `${path}?page=${lastPage}`,
      prev: currentPage > 1 ? `${path}?page=${currentPage - 1}` : null,
      next: currentPage < lastPage ? `${path}?page=${currentPage + 1}` : null,
    },
    meta: {
      current_page: currentPage,
      from: data.length > 0 ? 1 : null,
      last_page: lastPage,
      links: [],
      path,
      per_page: options.perPage ?? 15,
      to: data.length > 0 ? data.length : null,
      total: options.total ?? data.length,
    },
  }
}

export const recipeCategoryDto: RecipeCategoryDto = {
  id: 4,
  slug: 'parippu',
  name: 'Parippu',
  description: null,
  sort_order: 4,
}

export const canonicalCategoryDtos: RecipeCategoryDto[] = [
  { id: 1, slug: 'brinjal', name: 'Brinjal', description: null, sort_order: 1 },
  { id: 2, slug: 'chicken', name: 'Chicken', description: null, sort_order: 2 },
  { id: 3, slug: 'jackfruit', name: 'Jackfruit', description: null, sort_order: 3 },
  recipeCategoryDto,
  { id: 5, slug: 'potato', name: 'Potato', description: null, sort_order: 5 },
  { id: 6, slug: 'pumpkin', name: 'Pumpkin', description: null, sort_order: 6 },
]

export const recipeSummaryDto: RecipeSummaryDto = {
  id: 11,
  name: 'Sri Lankan Parippu Curry',
  summary: 'A coconut milk dhal curry.',
  category: recipeCategoryDto,
  origin_label: 'Sri Lanka',
  servings_label: 'Serves 4',
  base_servings: '4',
  yield_basis: 'source_stated',
  prep_minutes: 10,
  cook_minutes: 25,
  total_minutes: 35,
  time_basis: {
    preparation: 'source_stated',
    cooking: 'source_stated',
    total: 'derived',
  },
  published_at: '2026-12-01T00:00:00.000000Z',
}

export const recipeDetailDto: RecipeDetailDto = {
  ...recipeSummaryDto,
  time_text: { preparation: '10 minutes', cooking: '25 minutes', total: null },
  ingredients: [
    {
      id: 67,
      order: 1,
      name: 'Red lentils',
      ingredient: { id: 81, name: 'Red lentils (masoor dhal)' },
      original_quantity_text: '200',
      original_unit_text: 'g',
      quantity: {
        kind: 'exact',
        value: '200',
        upper_bound: null,
        unit: { id: 1, code: 'g', label: 'gram', symbol: 'g' },
      },
      preparation_note: 'washed',
      required_label: null,
    },
    {
      id: 68,
      order: 2,
      name: 'Coconut milk',
      ingredient: null,
      original_quantity_text: '1 cup',
      original_unit_text: null,
      quantity: { kind: 'unparsed', value: null, upper_bound: null, unit: null },
      preparation_note: null,
      required_label: null,
    },
  ],
  instructions: [
    { id: 2, step: 1, text: 'Wash the lentils.' },
    { id: 3, step: 2, text: 'Simmer until tender.' },
  ],
  sources: [{ id: 5, title: 'Family recipe book', url: null }],
  media: [],
}

export const recipeNutritionDto: NutritionDto = {
  basis: 'per_serving',
  energy_kcal: 564.9,
  protein_g: 7.33,
  fat_g: 50.95,
  saturated_fat_g: 12.22,
  carbohydrate_g: 15.79,
  fibre_g: 12.21,
  sodium_mg: 17.94,
  potassium_mg: 797.87,
  calcium_mg: 71.68,
  iron_mg: 2.45,
  vitamin_c_mg: 17.46,
  vitamin_a_ug: 74.69,
  food_name: null,
  source: 'Calculated from the recipe ingredients (IFCT 2017, USDA SR28)',
  confidence: 'low',
  salt_not_counted: true,
}

export const ingredientNutritionDto: NutritionDto = {
  ...recipeNutritionDto,
  basis: 'per_100g',
  energy_kcal: 338.95,
  protein_g: 24.35,
  fat_g: 0.75,
  food_name: 'Red lentils (dhal), dry',
  source: 'IFCT 2017 (B013)',
  confidence: null,
  salt_not_counted: false,
}

export const ingredientDto: IngredientDto = {
  id: 81,
  canonical_name: 'Red lentils (masoor dhal)',
  normalized_name: 'red lentils masoor dhal',
  description: null,
  status: 'active',
}

export const savedRecipeDto: SavedRecipeDto = {
  id: recipeSummaryDto.id,
  name: recipeSummaryDto.name,
  summary: recipeSummaryDto.summary,
  category: recipeCategoryDto,
  origin_label: 'Sri Lanka',
  servings_label: 'Serves 4',
  base_servings: '4.000',
  yield_basis: 'source_stated',
  prep_minutes: 10,
  cook_minutes: 25,
  total_minutes: 35,
  published_at: '2026-12-01T00:00:00.000000Z',
  saved_at: '2026-12-05T10:15:00.000000Z',
}

export const recipeHistoryEntryDto: RecipeHistoryEntryDto = {
  id: recipeSummaryDto.id,
  name: recipeSummaryDto.name,
  summary: recipeSummaryDto.summary,
  category: recipeCategoryDto,
  origin_label: 'Sri Lanka',
  servings_label: 'Serves 4',
  base_servings: '4.000',
  yield_basis: 'source_stated',
  prep_minutes: 10,
  cook_minutes: 25,
  total_minutes: 35,
  published_at: '2026-12-01T00:00:00.000000Z',
  viewed_at: '2026-12-06T08:30:00.000000Z',
}
