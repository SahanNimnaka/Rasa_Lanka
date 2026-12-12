/** Chart colours: RasaLanka brand first, then supporting hues. */
export const CHART_COLOURS = [
  '#B9442B', // terracotta
  '#2F7A3E', // leaf green
  '#E8A317', // turmeric amber
  '#0E7C86', // teal
  '#7C3AED', // violet
  '#DB2777', // rose
  '#2563EB', // blue
  '#3B1F14', // curry brown
  '#65A30D', // lime
  '#EA580C', // orange
]

export function colourAt(index: number): string {
  return CHART_COLOURS[index % CHART_COLOURS.length]
}
