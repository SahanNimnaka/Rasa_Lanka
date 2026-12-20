import type { NutritionDto } from '../../types/apiNutrition'
import type {
  RecipeCategoryDto,
  RecipeDetailDto,
  RecipeIngredientLineDto,
  RecipeInstructionStepDto,
  RecipeMediaDto,
  RecipeSourceReferenceDto,
  RecipeSummaryDto,
} from '../../types/apiRecipes'

export interface RecipeCategoryViewModel {
  id: string
  slug: string
  name: string
  description: string | null
  sortOrder: number | null
  imageUrl: string | null
}

export interface RecipeTimeBasisViewModel {
  preparation: string | null
  cooking: string | null
  total: string | null
}

export interface RecipeSummaryViewModel {
  id: string
  name: string
  summary: string | null
  category: RecipeCategoryViewModel | null
  /** Cover photo uploaded by an admin, or null. */
  imageUrl: string | null
  originLabel: string | null
  /** Yield wording exactly as written in the source recipe. */
  servingsLabel: string | null
  /** Numeric yield as stored by the API (string to keep decimal precision). */
  baseServings: string | null
  yieldBasis: string | null
  prepMinutes: number | null
  cookMinutes: number | null
  totalMinutes: number | null
  /** Alias of `totalMinutes` used by cards and filters. Never computed. */
  durationMinutes: number | null
  timeBasis: RecipeTimeBasisViewModel | null
  publishedAt: string | null
}

export interface RecipeQuantityViewModel {
  kind: string
  value: string | null
  upperBound: string | null
  unit: {
    id: string
    code: string
    label: string
    symbol: string | null
  } | null
}

export interface RecipeIngredientViewModel {
  id: string
  order: number | null
  /** Ingredient wording as written in the source recipe. */
  name: string
  ingredientId: string | null
  /** Canonical catalogue name, when the line is linked to an ingredient. */
  ingredientName: string | null
  /** Catalogue photo of the linked ingredient, or null. */
  ingredientImageUrl: string | null
  /** Short catalogue description of the linked ingredient. */
  ingredientDescription?: string | null
  /** Nutrition of the linked ingredient, per 100 g. */
  ingredientNutrition?: NutritionDto | null
  originalQuantityText: string | null
  originalUnitText: string | null
  quantity: RecipeQuantityViewModel
  preparationNote: string | null
  requiredLabel: string | null
}

export interface RecipeInstructionViewModel {
  id: string
  step: number
  text: string | null
}

export interface RecipeSourceViewModel {
  id: string
  title: string | null
  url: string | null
}

export interface RecipeMediaViewModel {
  id: string
  mediaType: string
  storageKey: string | null
  /** Address the API serves the file from; null when it has none. */
  url: string | null
  externalUrl: string | null
  title: string | null
  description: string | null
  altText: string | null
  durationSeconds: number | null
  sortOrder: number
  status: string
}

export interface RecipeDetailViewModel extends RecipeSummaryViewModel {
  timeText: {
    preparation: string | null
    cooking: string | null
    total: string | null
  }
  /** Nutrition per serving. */
  nutrition?: NutritionDto | null
  ingredients: RecipeIngredientViewModel[]
  instructions: RecipeInstructionViewModel[]
  images: RecipeImageViewModel[]
  sources: RecipeSourceViewModel[]
  media: RecipeMediaViewModel[]
}

export interface RecipeImageViewModel {
  id: string
  url: string
  altText: string | null
}

function toNullableString(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null
  }
  const text = String(value).trim()
  return text ? text : null
}

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function mapRecipeCategory(
  dto: RecipeCategoryDto,
): RecipeCategoryViewModel {
  return {
    id: String(dto.id),
    slug: dto.slug,
    name: dto.name,
    description: dto.description ?? null,
    sortOrder: toNullableNumber(dto.sort_order),
    imageUrl: toNullableString(dto.image_url),
  }
}

/**
 * Accepts the summary fields from the catalogue and from the customer
 * saved-recipe/history resources (where every field is optional).
 */
export function mapRecipeSummary(
  dto: Partial<RecipeSummaryDto> & { id: number },
): RecipeSummaryViewModel {
  const totalMinutes = toNullableNumber(dto.total_minutes)
  return {
    id: String(dto.id),
    name: toNullableString(dto.name) ?? 'Untitled recipe',
    summary: toNullableString(dto.summary),
    category: dto.category ? mapRecipeCategory(dto.category) : null,
    imageUrl: toNullableString(dto.image_url),
    originLabel: toNullableString(dto.origin_label),
    servingsLabel: toNullableString(dto.servings_label),
    baseServings: toNullableString(dto.base_servings),
    yieldBasis: toNullableString(dto.yield_basis),
    prepMinutes: toNullableNumber(dto.prep_minutes),
    cookMinutes: toNullableNumber(dto.cook_minutes),
    totalMinutes,
    durationMinutes: totalMinutes,
    timeBasis: dto.time_basis
      ? {
          preparation: toNullableString(dto.time_basis.preparation),
          cooking: toNullableString(dto.time_basis.cooking),
          total: toNullableString(dto.time_basis.total),
        }
      : null,
    publishedAt: dto.published_at ?? null,
  }
}

export function mapRecipeIngredient(
  dto: RecipeIngredientLineDto,
): RecipeIngredientViewModel {
  const unit = dto.quantity?.unit ?? null
  return {
    id: String(dto.id),
    order: toNullableNumber(dto.order),
    name: toNullableString(dto.name) ?? 'Unnamed ingredient',
    ingredientId: dto.ingredient ? String(dto.ingredient.id) : null,
    ingredientName: toNullableString(dto.ingredient?.name),
    ingredientImageUrl: toNullableString(dto.ingredient?.image_url),
    ingredientDescription: toNullableString(dto.ingredient?.description),
    ingredientNutrition: dto.ingredient?.nutrition ?? null,
    originalQuantityText: toNullableString(dto.original_quantity_text),
    originalUnitText: toNullableString(dto.original_unit_text),
    quantity: {
      kind: dto.quantity?.kind ?? 'unparsed',
      value: toNullableString(dto.quantity?.value),
      upperBound: toNullableString(dto.quantity?.upper_bound),
      unit: unit
        ? {
            id: String(unit.id),
            code: unit.code,
            label: unit.label,
            symbol: unit.symbol ?? null,
          }
        : null,
    },
    preparationNote: toNullableString(dto.preparation_note),
    requiredLabel: toNullableString(dto.required_label),
  }
}

export function mapRecipeInstruction(
  dto: RecipeInstructionStepDto,
): RecipeInstructionViewModel {
  return {
    id: String(dto.id),
    step: dto.step,
    text: toNullableString(dto.text),
  }
}

export function mapRecipeSource(
  dto: RecipeSourceReferenceDto,
): RecipeSourceViewModel {
  return {
    id: String(dto.id),
    title: toNullableString(dto.title),
    url: toNullableString(dto.url),
  }
}

export function mapRecipeMedia(dto: RecipeMediaDto): RecipeMediaViewModel {
  return {
    id: String(dto.id),
    mediaType: dto.media_type,
    storageKey: dto.storage_key,
    url: dto.url || dto.external_url || null,
    externalUrl: dto.external_url,
    title: toNullableString(dto.title),
    description: toNullableString(dto.description),
    altText: toNullableString(dto.alt_text),
    durationSeconds: toNullableNumber(dto.duration_seconds),
    sortOrder: dto.sort_order,
    status: dto.status,
  }
}

export function mapRecipeDetail(dto: RecipeDetailDto): RecipeDetailViewModel {
  return {
    ...mapRecipeSummary(dto),
    timeText: {
      preparation: toNullableString(dto.time_text?.preparation),
      cooking: toNullableString(dto.time_text?.cooking),
      total: toNullableString(dto.time_text?.total),
    },
    nutrition: dto.nutrition ?? null,
    ingredients: (dto.ingredients ?? [])
      .map(mapRecipeIngredient)
      .sort(
        (first, second) =>
          (first.order ?? Number.MAX_SAFE_INTEGER) -
          (second.order ?? Number.MAX_SAFE_INTEGER),
      ),
    instructions: (dto.instructions ?? [])
      .map(mapRecipeInstruction)
      .sort((first, second) => first.step - second.step),
    images: (dto.images ?? [])
      .filter((image) => Boolean(image.url))
      .map((image) => ({
        id: String(image.id),
        url: image.url,
        altText: toNullableString(image.alt_text),
      })),
    sources: (dto.sources ?? []).map(mapRecipeSource),
    media: (dto.media ?? [])
      .map(mapRecipeMedia)
      .sort((first, second) => first.sortOrder - second.sortOrder),
  }
}
