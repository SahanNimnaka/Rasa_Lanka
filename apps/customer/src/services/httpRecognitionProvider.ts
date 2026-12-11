import { apiClient, bootstrapCsrf, toApiError } from './api'
import type {
  IngredientRecognitionProvider,
  RecognitionResult,
  RecognitionSuggestion,
} from './recognitionService'
import type { ImagePreviewData } from '../types/ingredients'

/**
 * Real recognition provider: sends the photo to the Laravel endpoint
 * `POST /api/v1/ingredient-recognition`, which forwards it to the trained
 * six-ingredient model (services/recognition). The photo is not stored.
 * Every suggestion shown comes from that service; nothing is invented here.
 */

interface RecognitionSuggestionDto {
  label: string
  model_label?: string
  confidence: number | null
  ingredient_id: string | number | null
  uncertain?: boolean
}

type RecognitionResponseDto =
  | { status: 'unavailable'; reason: string }
  | {
      status: 'completed'
      provider: string
      suggestions: RecognitionSuggestionDto[]
    }

interface Envelope<T> {
  success: boolean
  data: T
}

/** Decodes a `data:` URL into a Blob without a network round trip. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl)
  if (!match) {
    throw new Error('The photo could not be read.')
  }
  const mime = match[1] ?? 'application/octet-stream'
  const payload = match[3]
  if (!match[2]) {
    return new Blob([decodeURIComponent(payload)], { type: mime })
  }
  const binary = atob(payload)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

function extensionFor(mime: string): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

export function mapRecognitionResponse(
  dto: RecognitionResponseDto,
): RecognitionResult {
  if (dto.status !== 'completed') {
    return { status: 'unavailable', reason: dto.reason }
  }
  const suggestions: RecognitionSuggestion[] = dto.suggestions.map((s) => ({
    label: s.label,
    confidence: typeof s.confidence === 'number' ? s.confidence : null,
    ingredientId: s.ingredient_id === null ? null : String(s.ingredient_id),
    uncertain: s.uncertain === true,
  }))
  return { status: 'completed', provider: dto.provider, suggestions }
}

export const httpRecognitionProvider: IngredientRecognitionProvider = {
  id: 'rasalanka-api',
  isAvailable: true,
  recognize: async (image: ImagePreviewData, signal?: AbortSignal) => {
    try {
      const blob = dataUrlToBlob(image.dataUrl)
      const form = new FormData()
      form.append('image', blob, `photo.${extensionFor(blob.type)}`)

      await bootstrapCsrf()
      const response = await apiClient.post<Envelope<RecognitionResponseDto>>(
        '/ingredient-recognition',
        form,
        { headers: { 'Content-Type': 'multipart/form-data' }, signal },
      )
      return mapRecognitionResponse(response.data.data)
    } catch (error) {
      throw toApiError(error)
    }
  },
}
