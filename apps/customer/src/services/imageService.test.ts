import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  dataUrlByteSize,
  prepareImageFile,
  validateImageFile,
} from './imageService'

function file(name: string, type: string, size = 10) {
  return new File([new Uint8Array(size)], name, { type })
}

describe('validateImageFile', () => {
  it('accepts WebP and large phone photos', () => {
    expect(validateImageFile(file('a.webp', 'image/webp'))).toEqual({ ok: true })
    expect(
      validateImageFile(file('big.jpg', 'image/jpeg', 12 * 1024 * 1024)),
    ).toEqual({ ok: true })
  })

  it('rejects other formats and files over 20 MB', () => {
    expect(validateImageFile(file('a.gif', 'image/gif')).ok).toBe(false)
    expect(
      validateImageFile(file('huge.jpg', 'image/jpeg', 20 * 1024 * 1024 + 1)),
    ).toMatchObject({ ok: false, error: 'Choose an image smaller than 20 MB.' })
  })
})

describe('dataUrlByteSize', () => {
  it('counts the decoded bytes of a base64 data URL', () => {
    expect(dataUrlByteSize(`data:image/jpeg;base64,${btoa('abcd')}`)).toBe(4)
    expect(dataUrlByteSize(`data:image/jpeg;base64,${btoa('abcde')}`)).toBe(5)
  })
})

describe('prepareImageFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('keeps the original when the browser cannot decode images itself', async () => {
    vi.stubGlobal('createImageBitmap', undefined)
    const prepared = await prepareImageFile(file('a.png', 'image/png', 7))
    expect(prepared.type).toBe('image/png')
    expect(prepared.size).toBe(7)
    expect(prepared.dataUrl).toMatch(/^data:image\/png;base64,/)
  })

  it('scales a large photo down to a JPEG no wider than the limit', async () => {
    const close = vi.fn()
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 4000, height: 3000, close }),
    )
    const drawImage = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      imageSmoothingQuality: 'low',
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      `data:image/jpeg;base64,${btoa('small')}`,
    )

    const prepared = await prepareImageFile(
      file('phone.jpg', 'image/jpeg', 6_000_000),
    )

    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 1200)
    expect(prepared).toEqual({
      dataUrl: `data:image/jpeg;base64,${btoa('small')}`,
      type: 'image/jpeg',
      size: 5,
    })
    expect(close).toHaveBeenCalled()
  })
})
