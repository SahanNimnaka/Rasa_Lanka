import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { RecipeMediaViewModel } from '../../services/mappers/recipeMappers'
import { RecipeMediaPanel } from './RecipeMediaPanel'

function media(overrides: Partial<RecipeMediaViewModel>): RecipeMediaViewModel {
  return {
    id: '1',
    mediaType: 'image',
    storageKey: 'recipe_media/11/a.jpg',
    url: 'https://app.example.test/api/v1/media/recipe_media/11/a.jpg',
    externalUrl: null,
    title: null,
    description: null,
    altText: 'Dhal in a clay pot',
    durationSeconds: null,
    sortOrder: 1,
    status: 'ready',
    ...overrides,
  }
}

describe('RecipeMediaPanel', () => {
  it('loads uploaded photos from the URL the API returns, never /storage/', () => {
    const { container } = render(<RecipeMediaPanel media={[media({})]} recipeName="Dhal Curry" />)

    const image = screen.getByAltText('Dhal in a clay pot')
    expect(image).toHaveAttribute('src', 'https://app.example.test/api/v1/media/recipe_media/11/a.jpg')
    expect(container.innerHTML).not.toContain('/storage/')
    expect(screen.getByText('Step-by-step images')).toBeInTheDocument()
  })

  it('treats media without an address as unavailable', () => {
    render(<RecipeMediaPanel media={[media({ url: null })]} recipeName="Dhal Curry" />)

    expect(screen.getByText('Video not available yet')).toBeInTheDocument()
    expect(screen.queryByAltText('Dhal in a clay pot')).not.toBeInTheDocument()
  })

  it('drops a photo that fails to load and falls back to the empty state', () => {
    render(<RecipeMediaPanel media={[media({})]} recipeName="Dhal Curry" />)

    fireEvent.error(screen.getByAltText('Dhal in a clay pot'))

    expect(screen.queryByAltText('Dhal in a clay pot')).not.toBeInTheDocument()
    expect(screen.getByText('Video not available yet')).toBeInTheDocument()
  })

  it('plays a video from its URL and offers a link when it cannot play', () => {
    const video = media({
      id: '2',
      mediaType: 'video',
      storageKey: null,
      url: 'https://videos.example.test/dhal.mp4',
      externalUrl: 'https://videos.example.test/dhal.mp4',
      title: 'Making dhal',
      altText: null,
    })
    const { container } = render(<RecipeMediaPanel media={[video]} recipeName="Dhal Curry" />)

    const source = container.querySelector('video source')
    expect(source).toHaveAttribute('src', 'https://videos.example.test/dhal.mp4')

    fireEvent.error(source as Element)

    expect(container.querySelector('video')).toBeNull()
    expect(screen.getByRole('link', { name: /Open the video/ })).toHaveAttribute(
      'href',
      'https://videos.example.test/dhal.mp4',
    )
  })
})
