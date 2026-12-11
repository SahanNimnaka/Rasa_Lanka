import { describe, expect, it } from 'vitest'
import { checkImageFile, MAX_IMAGE_BYTES } from './images'

describe('checkImageFile', () => {
  it('accepts common photo types', () => {
    expect(checkImageFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBeNull()
    expect(checkImageFile(new File(['x'], 'a.jpg', { type: 'image/jpeg' }))).toBeNull()
  })

  it('rejects other files and large photos', () => {
    expect(checkImageFile(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).toMatch(/JPG/)
    const big = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'big.png', { type: 'image/png' })
    expect(checkImageFile(big)).toMatch(/5 MB/)
  })
})
