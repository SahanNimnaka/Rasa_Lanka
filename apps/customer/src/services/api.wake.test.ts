import { beforeEach, describe, expect, it } from 'vitest'
import { AxiosError } from 'axios'
import { apiClient } from './api'
import { getApiWakeState, resetApiWakeForTests, retryApiRequest } from './apiWake'
import { makeAxiosResponse, setApiAdapter } from '../test/queryTestUtils'

beforeEach(() => resetApiWakeForTests())

describe('API client and the sleeping server', () => {
  it('reports the wake page, then replays the request only on Retry', async () => {
    let calls = 0
    let asleep = true
    setApiAdapter(async (config) => {
      calls += 1
      if (asleep) {
        throw new AxiosError('503', 'ERR_BAD_RESPONSE', config, undefined, {
          ...makeAxiosResponse(config, '<html>Waking up</html>'),
          status: 503,
          headers: { 'content-type': 'text/html' },
        })
      }
      return makeAxiosResponse(config, { data: [] })
    })

    await expect(apiClient.get('/recipes')).rejects.toThrow()
    expect(getApiWakeState()).toMatchObject({ sleeping: true, canRetry: true })
    expect(calls).toBe(1)

    asleep = false
    await expect(retryApiRequest()).resolves.toBe('awake')
    expect(calls).toBe(2)
    expect(getApiWakeState().sleeping).toBe(false)
  })
})
