/** `NutritionResource`: per 100 g for an ingredient, per serving for a recipe. */
export interface NutritionDto {
  basis: 'per_100g' | 'per_serving'
  energy_kcal: number
  protein_g: number | null
  fat_g: number | null
  saturated_fat_g: number | null
  carbohydrate_g: number | null
  fibre_g: number | null
  sodium_mg: number | null
  potassium_mg: number | null
  calcium_mg: number | null
  iron_mg: number | null
  vitamin_c_mg: number | null
  vitamin_a_ug: number | null
  /** The food the values were measured on, e.g. "Brinjal, raw". */
  food_name: string | null
  source: string | null
  confidence: 'high' | 'medium' | 'low' | null
  /** True when "salt to taste" is left out, so sodium is a minimum. */
  salt_not_counted: boolean
}
