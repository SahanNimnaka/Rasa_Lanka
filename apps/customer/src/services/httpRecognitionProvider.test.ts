import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, csrfClient } from './api'
import {
  dataUrlToBlob,
  httpRecognitionProvider,
  mapRecognitionResponse,
} from './httpRecognitionProvider'

// 1x1 PNG; responses below are fixtures, not model output.
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

afterEach(() => {
  vi.restoreAllMocks()
})

describe('dataUrlToBlob', () => {
  it('decodes base64 data URLs with their mime type', () => {
    const blob = dataUrlToBlob(PNG)
    expect(blob.type).toBe('image/png')
    expect(blob.size).toBe(70)
  })

  it('rejects strings that are not data URLs', () => {
    expect(() => dataUrlToBlob('https://example.com/a.png')).toThrow()
  })
})

describe('mapRecognitionResponse', () => {
  it('maps completed responses, keeping uncertain flags and unlinked labels', () => {
    expect(
      mapRecognitionResponse({
        status: 'completed',
        provider: 'rasalanka6-yolo11n-v1',
        suggestions: [
          { label: 'Brinjal', confidence: 81.2, ingredient_id: 5, uncertain: false },
          { label: 'Pumpkin', confidence: 20, ingredient_id: null, uncertain: true },
        ],
      }),
    ).toEqual({
      status: 'completed',
      provider: 'rasalanka6-yolo11n-v1',
      suggestions: [
        { label: 'Brinjal', confidence: 81.2, ingredientId: '5', uncertain: false },
        { label: 'Pumpkin', confidence: 20, ingredientId: null, uncertain: true },
      ],
    })
  })

  it('passes through unavailable responses', () => {
    expect(mapRecognitionResponse({ status: 'unavailable', reason: 'off' })).toEqual({
      status: 'unavailable',
      reason: 'off',
    })
  })
})

describe('httpRecognitionProvider', () => {
  it('posts the photo as multipart form data after fetching the CSRF cookie', async () => {
    const csrf = vi.spyOn(csrfClient, 'get').mockResolvedValue({} as never)
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        success: true,
        data: {
          status: 'completed',
          provider: 'rasalanka6-yolo11n-v1',
          suggestions: [{ label: 'Brinjal', confidence: 60, ingredient_id: '3', uncertain: false }],
        },
      },
    } as never)

    const result = await httpRecognitionProvider.recognize({ dataUrl: PNG, source: 'upload' })

    expect(csrf).toHaveBeenCalledWith('/sanctum/csrf-cookie')
    expect(post).toHaveBeenCalledTimes(1)
    const [url, body, config] = post.mock.calls[0]
    expect(url).toBe('/ingredient-recognition')
    expect(body).toBeInstanceOf(FormData)
    const file = (body as FormData).get('image') as File
    expect(file.type).toBe('image/png')
    expect(file.name).toBe('photo.png')
    expect(config?.headers).toMatchObject({ 'Content-Type': 'multipart/form-data' })
    expect(result).toEqual({
      status: 'completed',
      provider: 'rasalanka6-yolo11n-v1',
      suggestions: [{ label: 'Brinjal', confidence: 60, ingredientId: '3', uncertain: false }],
    })
  })

  it('turns failures into ApiError', async () => {
    vi.spyOn(csrfClient, 'get').mockResolvedValue({} as never)
    vi.spyOn(apiClient, 'post').mockRejectedValue(new Error('boom'))

    await expect(
      httpRecognitionProvider.recognize({ dataUrl: PNG, source: 'upload' }),
    ).rejects.toMatchObject({ name: 'ApiError' })
  })
})
