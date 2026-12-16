export type Quality = 'good' | 'bad' | 'stale' | 'uncertain'

/**
 * Reads the plain names and Ignition's quality text (`Good`, `Bad_NotFound`, `Uncertain_LastKnownValue`),
 * which may end with a diagnostic message: `Bad_NotFound("…")`.
 * Not set at all is good. Null or unreadable is uncertain, so that a value never looks better than it is.
 */
export function parseQuality(raw: unknown): Quality {
  if (raw === undefined) return 'good'
  if (typeof raw !== 'string') return 'uncertain'
  const text = raw.trim().toLowerCase().replace(/\(.*$/s, '')
  if (text === 'stale' || text === 'bad_stale') return 'stale'
  const family = text.split('_')[0]
  if (family === 'good') return 'good'
  return family === 'bad' || family === 'error' ? 'bad' : 'uncertain'
}

export const qualityLabel = (quality: Quality): string =>
  quality === 'good' ? '' : quality === 'bad' ? 'bad quality' : quality

/** Shows a value as given. Rounding belongs to the binding. */
export function formatValue(raw: unknown): string {
  return raw === null || raw === undefined || typeof raw === 'object' ? '—' : String(raw)
}
