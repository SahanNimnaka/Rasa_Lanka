import { useEffect, useMemo, useRef, useState } from 'react'
import { ImageIcon, ImagePlus, Trash2 } from 'lucide-react'
import { Button } from './Button'
import { cn } from '../../utils/cn'
import { ACCEPTED_IMAGE_TYPES, checkImageFile } from '../../utils/images'

/** Small square photo for table rows and cards, with a neutral placeholder. */
export function Thumb({
  src,
  alt,
  className,
}: {
  src?: string | null
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const show = Boolean(src) && !failed
  return (
    <div
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-light-border bg-accent',
        className,
      )}
    >
      {show ? (
        <img alt={alt} className="h-full w-full object-cover" loading="lazy" onError={() => setFailed(true)} src={src ?? undefined} />
      ) : (
        <ImageIcon aria-hidden className="h-1/2 w-1/2 text-muted" />
      )}
    </div>
  )
}

interface ImageUploadProps {
  label?: string
  /** Current saved photo. */
  imageUrl?: string | null
  /** Called with a checked file. Throw to show an error. */
  onSelect: (file: File) => Promise<void> | void
  onRemove?: () => Promise<void> | void
  disabled?: boolean
  busy?: boolean
  /** Photo picked but not uploaded yet (for items that don't exist yet). */
  pendingFile?: File | null
  hint?: string
}

/** Photo picker with preview, change and remove. */
export function ImageUpload({
  label = 'Photo',
  imageUrl,
  onSelect,
  onRemove,
  disabled,
  busy,
  pendingFile,
  hint = 'JPG, PNG, WebP or GIF, up to 5 MB.',
}: ImageUploadProps) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const pendingUrl = useMemo(
    () => (pendingFile ? URL.createObjectURL(pendingFile) : null),
    [pendingFile],
  )
  useEffect(
    () => () => {
      if (pendingUrl) URL.revokeObjectURL(pendingUrl)
    },
    [pendingUrl],
  )

  const preview = pendingUrl ?? imageUrl ?? null

  const pick = async (file: File | undefined) => {
    if (!file) return
    const problem = checkImageFile(file)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    try {
      await onSelect(file)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload this photo.')
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="mb-4">
      <span className="mb-1.5 block text-sm font-semibold text-foreground">{label}</span>
      <div className="flex items-center gap-4">
        <Thumb alt={label} className="h-24 w-24 rounded-xl" src={preview} />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={disabled || busy}
              onClick={() => input.current?.click()}
              size="sm"
              variant="secondary"
            >
              <ImagePlus className="h-4 w-4" />
              {busy ? 'Uploading...' : preview ? 'Change photo' : 'Add photo'}
            </Button>
            {onRemove && preview && (
              <Button
                disabled={disabled || busy}
                onClick={async () => {
                  setError(null)
                  try {
                    await onRemove()
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Could not remove this photo.')
                  }
                }}
                size="sm"
                variant="ghost"
              >
                <Trash2 className="h-4 w-4 text-destructive" /> Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-muted">{hint}</p>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
      <input
        accept={ACCEPTED_IMAGE_TYPES}
        aria-label={`Choose ${label.toLowerCase()}`}
        className="hidden"
        onChange={(e) => void pick(e.target.files?.[0])}
        ref={input}
        type="file"
      />
    </div>
  )
}
