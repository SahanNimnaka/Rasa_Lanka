/**
 * - `catalogue`: chosen from the Laravel ingredient catalogue
 * - `recognition`: suggested by a real recognition service (not yet available)
 * - `manual`: legacy free-text entry
 */
export type IngredientSource = 'recognition' | 'catalogue' | 'manual'

export interface SelectedIngredient {
  id: string
  name: string
  confidence?: number
  source: IngredientSource
  preparation?: string | null
  isRequired?: boolean | null
}

export const MEASUREMENT_UNITS = [
  'g',
  'kg',
  'ml',
  'l',
  'cup',
  'tsp',
  'tbsp',
  'piece',
  'sprig',
  'pinch',
] as const

export type MeasurementUnit = (typeof MEASUREMENT_UNITS)[number]

export interface IngredientQuantity {
  quantity: string
  unit: string
}

export interface IngredientWithQuantity
  extends SelectedIngredient, IngredientQuantity {
  image?: string
}

export interface ImagePreviewData {
  dataUrl: string
  name?: string
  size?: number
  type?: string
  source: 'camera' | 'gallery' | 'upload' | 'recent'
  /** Server-provided URL after upload (if uploaded via the ingredient-images API). */
  serverUrl?: string | null
  /** Server-provided image ID after upload (for later deletion). */
  imageId?: string | null
}

export interface IngredientRecognitionState {
  image?: ImagePreviewData
}

export interface IngredientQuantitiesState {
  ingredients: Array<SelectedIngredient | IngredientWithQuantity>
}
