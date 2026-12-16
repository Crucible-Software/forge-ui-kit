/** Matches text to one of `keys`, ignoring case and surrounding spaces. Null for anything else. */
export function oneOf<K extends string>(raw: unknown, keys: readonly K[]): K | null {
  if (typeof raw !== 'string') return null
  const text = raw.trim().toLowerCase()
  return keys.find((key) => key.toLowerCase() === text) ?? null
}
