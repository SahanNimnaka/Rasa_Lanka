import { describe, expect, it } from 'vitest'
import { AxiosError, type AxiosResponse } from 'axios'
import { toFormErrors } from './api'

describe('toFormErrors', () => {
  it('maps Laravel validation details to one message per field', () => {
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 422,
      data: {
        success: false,
        error: {
          code: 'validation_failed',
          message: 'The given data was invalid.',
          details: { source_title: ['The source title field is required.'] },
        },
      },
    } as AxiosResponse)

    expect(toFormErrors(error, 'fallback')).toEqual({
      source_title: 'The source title field is required.',
    })
  })

  it('falls back to a form-level message', () => {
    expect(toFormErrors(new Error('boom'), 'Failed to save.')).toEqual({
      _form: 'The request could not be completed. Please try again.',
    })
  })
})
