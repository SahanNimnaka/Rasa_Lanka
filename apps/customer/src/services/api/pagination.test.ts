// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { laravelPage, paginatedEnvelope } from '../../test/queryFixtures'
import { toListResult } from './pagination'

describe('toListResult', () => {
  it('normalises the Laravel resource-collection shape', () => {
    const result = toListResult(
      laravelPage([{ id: 1 }], { currentPage: 2, lastPage: 3, total: 31 }),
    )
    expect(result.data).toEqual([{ id: 1 }])
    expect(result.pagination).toMatchObject({
      current_page: 2,
      last_page: 3,
      total: 31,
    })
    expect(result.links.next).toContain('page=3')
  })

  it('normalises the ApiResponse::paginated envelope', () => {
    const result = toListResult(
      paginatedEnvelope([{ id: 1 }, { id: 2 }], { lastPage: 2, total: 17 }),
    )
    expect(result.data).toHaveLength(2)
    expect(result.pagination.total).toBe(17)
    expect(result.links.next).not.toBeNull()
  })

  it('degrades safely for an unexpected body', () => {
    const result = toListResult({} as never)
    expect(result.data).toEqual([])
    expect(result.pagination.current_page).toBe(1)
    expect(result.links.next).toBeNull()
  })
})
