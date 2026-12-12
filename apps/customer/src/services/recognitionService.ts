import type { ImagePreviewData } from '../types/ingredients'

/**
 * Ingredient-recognition integration boundary.
 *
 * The customer flow depends only on the `IngredientRecognitionProvider`
 * interface below. The real provider (`httpRecognitionProvider`, which calls
 * `POST /api/v1/ingredient-recognition`) is registered in main.tsx when
 * VITE_RECOGNITION_ENABLED=true. Otherwise the active provider reports
 * `unavailable` and the customer selects ingredients manually from the
 * Laravel catalogue.
 *
 * Never return invented detections from a provider: every suggestion must
 * come from a real recognition service.
 */

export const RECOGNITION_UNAVAILABLE_NOTICE =
  'Automatic ingredient recognition is not available yet. Your photo is not analysed — choose the ingredients you have from the catalogue below.'

export interface RecognitionSuggestion {
  /** Label produced by the recognition service. */
  label: string
  /** 0–100, as reported by the service; null if it reports none. */
  confidence: number | null
  /** Catalogue ingredient ID when the service resolved one. */
  ingredientId: string | null
  /**
   * True when the model saw the ingredient but below its decision
   * threshold. Shown as "please check" so the customer decides.
   */
  uncertain?: boolean
}

export type RecognitionResult =
  | { status: 'unavailable'; reason: string }
  | {
      status: 'completed'
      suggestions: RecognitionSuggestion[]
      /** Identifies the model/service version for transparency. */
      provider: string
    }

export interface IngredientRecognitionProvider {
  readonly id: string
  readonly isAvailable: boolean
  recognize: (
    image: ImagePreviewData,
    signal?: AbortSignal,
  ) => Promise<RecognitionResult>
}

/** Default provider while recognition is deferred. Performs no analysis. */
export const unavailableRecognitionProvider: IngredientRecognitionProvider = {
  id: 'unavailable',
  isAvailable: false,
  recognize: async () => ({
    status: 'unavailable',
    reason: RECOGNITION_UNAVAILABLE_NOTICE,
  }),
}

let activeProvider: IngredientRecognitionProvider =
  unavailableRecognitionProvider

export function getRecognitionProvider(): IngredientRecognitionProvider {
  return activeProvider
}

/** Registers a real provider (or a test double). Pass null to reset. */
export function setRecognitionProvider(
  provider: IngredientRecognitionProvider | null,
): void {
  activeProvider = provider ?? unavailableRecognitionProvider
}
