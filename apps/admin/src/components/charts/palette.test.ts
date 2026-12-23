import { describe, expect, it } from 'vitest'
import { colourAt, colourFor } from './palette'

describe('chart colours', () => {
  it('gives statuses the colour of their meaning, whatever their position', () => {
    expect(colourFor('active', 0)).toBe('#2F7A3E')
    expect(colourFor('Suspended', 0)).toBe('#B9442B')
    expect(colourFor('published', 3)).toBe('#2F7A3E')
    expect(colourFor('Pending deletion', 1)).toBe('#D99A1E')
  })

  it('falls back to the palette for other names', () => {
    expect(colourFor('Brinjal', 2)).toBe(colourAt(2))
  })
})
