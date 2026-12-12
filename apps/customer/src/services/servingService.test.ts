import { describe, expect, it } from 'vitest'
import {
  adultPortions,
  clampHousehold,
  describeHousehold,
  formatPortions,
  householdFromServings,
  householdSize,
  MAX_SERVINGS,
} from './servingService'

describe('household portions', () => {
  it('uses the research factors for each age group', () => {
    // 0.46 + 0.77 + 1.00 + 0.80 (FAO/WHO/UNU 2004, ICMR-NIN 2020 energy ratios)
    expect(adultPortions({ smallKids: 1, kids: 1, adults: 1, elderly: 1 })).toBe(3.03)
    expect(adultPortions(householdFromServings(4))).toBe(4)
  })

  it('treats a plain head count as adults', () => {
    expect(householdFromServings(3)).toEqual({ smallKids: 0, kids: 0, adults: 3, elderly: 0 })
  })

  it('keeps counts whole and the total between 1 and the maximum', () => {
    expect(clampHousehold({ adults: 0 })).toEqual({ smallKids: 0, kids: 0, adults: 1, elderly: 0 })
    expect(clampHousehold({ adults: 2.7, kids: -1 })).toMatchObject({ adults: 2, kids: 0 })
    const big = clampHousehold({ adults: 15, kids: 10 })
    expect(householdSize(big)).toBe(MAX_SERVINGS)
    expect(big).toMatchObject({ adults: 10, kids: 10 })
  })

  it('describes the household in reading order', () => {
    expect(describeHousehold({ smallKids: 2, kids: 1, adults: 2, elderly: 1 })).toBe(
      '2 adults, 1 kid, 2 small kids, 1 elderly person',
    )
  })

  it('formats portions without a trailing .0', () => {
    expect(formatPortions(4.03)).toBe('4')
    expect(formatPortions(2.77)).toBe('2.8')
    expect(formatPortions(2)).toBe('2')
  })
})
