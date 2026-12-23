/**
 * Chart colours: RasaLanka brand first, then earthy supporting hues that
 * sit with them (no violet, pink or electric blue), so charts read as one
 * family.
 */
export const CHART_COLOURS = [
  '#B9442B', // terracotta
  '#2F7A3E', // leaf green
  '#D99A1E', // turmeric amber
  '#0E6E75', // deep teal
  '#7A5236', // cinnamon brown
  '#7E9A5B', // curry-leaf sage
  '#C9774F', // clay
  '#4B5D6B', // slate
  '#9B8A2E', // mustard olive
  '#3B1F14', // curry brown
]

export function colourAt(index: number): string {
  return CHART_COLOURS[index % CHART_COLOURS.length]
}

/** Status names always get the colour of what they mean. */
const STATUS_COLOURS: Record<string, string> = {
  active: '#2F7A3E',
  published: '#2F7A3E',
  suspended: '#B9442B',
  archived: '#B9442B',
  unpublished: '#4B5D6B',
  draft: '#D99A1E',
  pending_deletion: '#D99A1E',
}

/**
 * Colour for a named slice: a fixed colour for known statuses (so "Active"
 * is never red), otherwise the palette colour for its position.
 */
export function colourFor(name: string, index: number): string {
  return STATUS_COLOURS[name.trim().toLowerCase().replace(/\s+/g, '_')] ?? colourAt(index)
}
