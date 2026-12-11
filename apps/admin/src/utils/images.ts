export const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif'
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Returns an error message when the file can't be uploaded, otherwise null. */
export function checkImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.split(',').includes(file.type)) {
    return 'Use a JPG, PNG, WebP or GIF photo.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'The photo must be 5 MB or smaller.'
  }
  return null
}
