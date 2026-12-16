import type { HTMLAttributes, KeyboardEvent } from 'react'

/** Makes an element a button for the mouse, Enter and Space, or a plain image when not interactive. */
export function activateProps(interactive: boolean, fire: () => void): HTMLAttributes<HTMLElement> {
  if (!interactive) return { role: 'img' }
  return {
    role: 'button',
    tabIndex: 0,
    onClick: fire,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) fire()
    },
  }
}
