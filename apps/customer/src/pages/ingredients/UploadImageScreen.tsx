import { useState, type ChangeEvent, type DragEvent } from 'react'
import { ImagePlus, RotateCcw, Trash } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import {
  formatFileSize,
  prepareImageFile,
  validateImageFile,
} from '../../services/imageService'
import { toApiError } from '../../services/api'
import { authService } from '../../services/authService'
import {
  getRecentImages,
  rememberRecentImage,
  type RecentImage,
} from '../../services/recentImages'
import type { ImagePreviewData } from '../../types/ingredients'
import { ingredientImageFor } from '../../utils/ingredientImages'

interface UploadLocationState {
  preloadedImage?: ImagePreviewData
}

const RED_LENTILS_FALLBACK = ingredientImageFor('Red Lentils') ?? undefined

export function UploadImageScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = useNavigateBack('/home')
  const preloadedImage = (location.state as UploadLocationState | null)
    ?.preloadedImage

  const [selected, setSelected] = useState<ImagePreviewData | null>(
    preloadedImage ?? null,
  )
  const [recentImages, setRecentImages] = useState<RecentImage[]>(() =>
    getRecentImages(),
  )
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  function openPicker() {
    const input = document.getElementById('ingredient-image-input')
    if (input instanceof HTMLInputElement) {
      input.value = ''
      input.click()
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) {
      setNotice('Image selection was cancelled.')
      return
    }

    const validation = validateImageFile(file)
    if (!validation.ok) {
      setError(validation.error)
      return
    }

    try {
      const { dataUrl, size, type } = await prepareImageFile(file)
      const image: ImagePreviewData = {
        dataUrl,
        name: file.name,
        size,
        type,
        source: 'upload',
      }
      setSelected(image)
      setError('')
      setNotice('')
      setRecentImages(
        rememberRecentImage({
          id: `upload-${Date.now()}`,
          name: file.name,
          dataUrl,
          createdAt: Date.now(),
        }),
      )
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'We could not open that image. Please try again.',
      )
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    void handleFile(event.target.files?.[0])
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    void handleFile(event.dataTransfer.files?.[0])
  }

  function handleRemove() {
    setSelected(null)
    setNotice('Image removed. Choose another image to continue.')
  }

  async function handleContinue() {
    if (!selected) {
      setError('Choose an image before continuing.')
      return
    }

    // Convert data URL to a File for upload.
    try {
      const response = await fetch(selected.dataUrl)
      const blob = await response.blob()
      const file = new File(
        [blob],
        selected.name ?? 'ingredient-image.jpg',
        { type: selected.type ?? 'image/jpeg' },
      )

      const uploaded = await authService.uploadIngredientImage(file)
      const image: ImagePreviewData = {
        dataUrl: selected.dataUrl,
        name: selected.name,
        size: selected.size,
        type: selected.type,
        source: selected.source,
        serverUrl: uploaded.url,
        imageId: uploaded.id,
      }
      navigate('/ingredients/recognition', { state: { image } })
    } catch (caughtError) {
      const apiError = toApiError(caughtError)
      setError(
        apiError.status === 413
          ? 'That image is too large to upload. Try another photo.'
          : 'Could not upload the image. Please try again.',
      )
    }
  }

  function selectRecent(image: RecentImage) {
    if (!image.dataUrl) {
      setError('This preview is no longer available. Choose the image again.')
      return
    }
    setSelected({
      dataUrl: image.dataUrl,
      name: image.name,
      source: 'recent',
    })
    setError('')
    setNotice('')
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="upload-title">
      <ScreenHeader onBack={goBack} />

      <section className="lg:mx-auto lg:max-w-6xl">
        <h1
          className="font-display text-[1.8rem] leading-tight"
          id="upload-title"
        >
          Upload Image
        </h1>

        <div
          className={`relative mt-[15px] h-[260px] overflow-hidden rounded-card border border-light-border bg-warm-cream ${isDragging ? 'opacity-80' : ''}`}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(event) => {
            event.preventDefault()
            setIsDragging(true)
          }}
          onDrop={handleDrop}
        >
          <button
            className="absolute inset-0 h-full w-full"
            onClick={openPicker}
            type="button"
          >
            <img
              alt={selected ? 'Selected ingredient image preview' : ''}
              aria-hidden={selected ? undefined : 'true'}
              className="absolute inset-0 h-full w-full object-cover"
              src={selected?.dataUrl ?? RED_LENTILS_FALLBACK}
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-forest-green/35"
            />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
              <ImagePlus aria-hidden="true" size={40} strokeWidth={1.5} />
              <span className="sr-only">Image upload area</span>
            </span>
          </button>

          {selected && (
            <div className="absolute right-3 top-3 z-10 flex gap-2">
              <Button
                aria-label="Replace selected image"
                className="h-8 w-8 rounded-full border border-white/40 bg-black/35 p-0 text-white"
                onClick={openPicker}
                size="sm"
                variant="ghost"
              >
                <RotateCcw aria-hidden="true" size={15} />
              </Button>
              <Button
                aria-label="Remove selected image"
                className="h-8 w-8 rounded-full border border-white/40 bg-black/35 p-0 text-white"
                onClick={handleRemove}
                size="sm"
                variant="ghost"
              >
                <Trash aria-hidden="true" size={15} />
              </Button>
            </div>
          )}

          {selected && (
            <div className="absolute inset-x-3 bottom-3 z-10 rounded-lg bg-warm-cream/95 px-3 py-2 text-left">
              <p className="truncate text-xs font-semibold text-dark-text">
                {selected.name ?? 'Selected image'}
              </p>
              <p className="text-[11px] text-secondary-text">
                {selected.size
                  ? formatFileSize(selected.size)
                  : 'Ready to review'}
              </p>
            </div>
          )}
        </div>

        <p className="mt-10 text-center text-sm font-medium text-dark-text">
          Choose a clear photo of your ingredients
        </p>
        <p className="mt-2 text-center text-xs text-secondary-text">
          JPG, PNG or WebP. Large photos are made smaller before upload.
        </p>

        {error && (
          <p
            className="mt-3 text-center text-sm font-medium text-chilli-red"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            aria-live="polite"
            className="mt-3 text-center text-xs text-secondary-text"
            role="status"
          >
            {notice}
          </p>
        )}

        <Button
          className="mt-8 h-12 w-full text-sm"
          onClick={selected ? handleContinue : openPicker}
          size="lg"
        >
          {selected ? 'Continue with Image' : 'Choose Image'}
        </Button>

        <section aria-labelledby="recent-title" className="mt-12">
          <h2
            className="font-display text-base font-semibold"
            id="recent-title"
          >
            Recent Images
          </h2>
          {recentImages.length === 0 ? (
            <p className="mt-3 text-sm text-secondary-text">
              No recent images in this session.
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-3 gap-[9px]">
              {recentImages.slice(0, 3).map((image) => (
                <li key={image.id}>
                  <button
                    className="w-full text-left"
                    onClick={() => selectRecent(image)}
                    type="button"
                  >
                    <Card className="overflow-hidden p-0">
                      {image.dataUrl ? (
                        <img
                          alt={image.name}
                          className="block h-[68px] w-full bg-warm-cream object-cover"
                          src={image.dataUrl}
                        />
                      ) : (
                        <span className="flex h-[68px] w-full items-center justify-center bg-warm-cream text-xs text-secondary-text">
                          Preview unavailable
                        </span>
                      )}
                      <span className="block truncate p-2 text-[11px] font-medium text-dark-text">
                        {image.name}
                      </span>
                    </Card>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <label className="sr-only" htmlFor="ingredient-image-input">
          Choose an ingredient image
        </label>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          id="ingredient-image-input"
          onChange={handleInputChange}
          type="file"
        />
      </section>
    </MobileScreen>
  )
}
