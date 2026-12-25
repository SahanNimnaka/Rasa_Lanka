export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

/**
 * Largest original we accept. Photos are shrunk before they leave the device
 * (see prepareImageFile), so a full-size phone photo is fine here.
 */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024

/**
 * Longest side sent for recognition. The model looks at 640px, so 1600px keeps
 * plenty of detail for close-ups while making uploads small and quick.
 */
export const RECOGNITION_MAX_SIDE = 1600

export type ImageValidationResult = { ok: true } | { ok: false; error: string }

function hasSupportedExtension(fileName: string) {
  return /\.(jpe?g|png|webp)$/i.test(fileName)
}

export function validateImageFile(file: File): ImageValidationResult {
  const hasKnownType = (ACCEPTED_IMAGE_TYPES as readonly string[]).includes(
    file.type,
  )

  if (file.type && !hasKnownType) {
    return { ok: false, error: 'Only JPG, PNG and WebP images are supported.' }
  }

  if (!file.type && !hasSupportedExtension(file.name)) {
    return { ok: false, error: 'Only JPG, PNG and WebP images are supported.' }
  }

  if (file.size === 0) {
    return { ok: false, error: 'That image is empty. Choose another file.' }
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Choose an image smaller than 20 MB.' }
  }

  return { ok: true }
}

export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onerror = () =>
      reject(new Error('We could not read that image. Please try again.'))
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }
      reject(new Error('We could not read that image. Please try again.'))
    }
    reader.readAsDataURL(file)
  })
}

export interface PreparedImage {
  dataUrl: string
  type: string
  size: number
}

/** Bytes held by a base64 `data:` URL. */
export function dataUrlByteSize(dataUrl: string) {
  const comma = dataUrl.indexOf(',')
  const payload = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((payload.length * 3) / 4) - padding)
}

/**
 * Reads a photo the way the recognition model wants it: turned upright using
 * its EXIF orientation and scaled so its longest side is at most `maxSide`,
 * as a JPEG. Phone photos shrink from several MB to a few hundred KB, so they
 * upload quickly and stay under the server's limits.
 *
 * Falls back to the original file where the browser cannot decode it this way.
 */
export async function prepareImageFile(
  file: File,
  maxSide = RECOGNITION_MAX_SIDE,
): Promise<PreparedImage> {
  const original = async (): Promise<PreparedImage> => ({
    dataUrl: await readImageFile(file),
    type: file.type || 'image/jpeg',
    size: file.size,
  })

  if (
    typeof createImageBitmap !== 'function' ||
    typeof document === 'undefined'
  ) {
    return original()
  }

  let bitmap: ImageBitmap | null = null
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) {
      return original()
    }
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    if (!dataUrl.startsWith('data:image/jpeg')) {
      return original()
    }
    const size = dataUrlByteSize(dataUrl)
    // A small JPEG that needed no scaling is kept as it was.
    if (scale === 1 && file.type === 'image/jpeg' && file.size <= size) {
      return original()
    }
    return { dataUrl, type: 'image/jpeg', size }
  } catch {
    return original()
  } finally {
    bitmap?.close()
  }
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
