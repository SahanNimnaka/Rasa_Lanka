import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('writes a header row and quotes values with commas or quotes', () => {
    expect(
      toCsv([
        { name: 'Pol Sambol, spicy', count: 3 },
        { name: 'Say "hi"', count: 0 },
      ]),
    ).toBe('name,count\n"Pol Sambol, spicy",3\n"Say ""hi""",0')
  })

  it('returns an empty string for no rows', () => {
    expect(toCsv([])).toBe('')
  })
})
