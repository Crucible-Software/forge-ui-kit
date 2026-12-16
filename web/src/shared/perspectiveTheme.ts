import { useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark'

function parseRgbLuminance(colorStr: string): number | null {
  const match = colorStr.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return null
  const r = Number(match[1]) / 255
  const g = Number(match[2]) / 255
  const b = Number(match[3]) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function detectPerspectiveThemeMode(el?: HTMLElement | null): ThemeMode {
  if (typeof document === 'undefined') return 'light'
  const root = document.documentElement
  const attr = (
    root.getAttribute('data-theme') ||
    document.body?.getAttribute('data-theme') ||
    root.className ||
    ''
  ).toLowerCase()

  if (attr.includes('dark')) return 'dark'
  if (attr.includes('light')) return 'light'

  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    // A transparent element says nothing about the theme, so the page is read instead.
    for (const target of [el, document.body, root]) {
      if (!target) continue
      const bg = window.getComputedStyle(target).backgroundColor
      const lum = parseRgbLuminance(bg)
      if (lum !== null && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
        return lum < 0.45 ? 'dark' : 'light'
      }
    }
  }
  return 'light'
}

const subscribers = new Set<() => void>()
let stopWatching: (() => void) | null = null

function watchTheme(): () => void {
  const notify = () => subscribers.forEach((cb) => cb())
  const { documentElement: root, head } = document
  // Perspective changes theme by swapping a <link> in <head>. `load` does not bubble, so capture it.
  head.addEventListener('load', notify, true)
  const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(notify)
  observer?.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
  return () => {
    head.removeEventListener('load', notify, true)
    observer?.disconnect()
  }
}

/** Calls back when the page's theme may have changed. All subscribers share one watcher. */
export function subscribeThemeChange(cb: () => void): () => void {
  if (typeof document === 'undefined') return () => {}
  subscribers.add(cb)
  stopWatching ??= watchTheme()
  return () => {
    subscribers.delete(cb)
    if (subscribers.size === 0) {
      stopWatching?.()
      stopWatching = null
    }
  }
}

export function usePerspectiveThemeMode(
  requested: string | Record<string, unknown> | undefined,
  ref?: React.RefObject<HTMLElement | null>,
): ThemeMode | Record<string, unknown> {
  const [detected, setDetected] = useState<ThemeMode>(() => detectPerspectiveThemeMode(ref?.current))

  useEffect(() => {
    if (requested !== 'auto' && requested !== undefined) return
    const update = () => setDetected(detectPerspectiveThemeMode(ref?.current))
    update()
    return subscribeThemeChange(update)
  }, [requested, ref])

  if (requested && typeof requested === 'object') return requested
  if (requested === 'dark' || requested === 'light') return requested
  return detected
}

/** Theme mode of the page, for HMI colours that differ between light and dark. */
export function useHmiMode(): ThemeMode {
  return usePerspectiveThemeMode('auto') as ThemeMode
}
