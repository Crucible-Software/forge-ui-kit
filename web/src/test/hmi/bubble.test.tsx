import React from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createMockPerspectiveProps } from '@/test/mockPerspective'
import { InstrumentBubbleComponent, InstrumentBubbleProps } from '@/components/instrument-bubble/InstrumentBubble'

const bubble = (p: Partial<InstrumentBubbleProps> = {}) => {
  const h = createMockPerspectiveProps<InstrumentBubbleProps>({ letters: 'TI', number: '101', sharedDisplay: false, interactive: true, selected: false, ...p })
  return { el: render(<InstrumentBubbleComponent {...h.componentProps} />).getByTestId('forge-instrument-bubble'), events: h.events }
}
it('fires onClick by mouse, Enter and Space with its own identity', () => {
  const { el, events } = bubble()
  fireEvent.click(el); fireEvent.keyDown(el, { key: 'Enter' }); fireEvent.keyDown(el, { key: ' ' }); fireEvent.keyDown(el, { key: 'a' })
  expect(events).toEqual(Array(3).fill({ name: 'onClick', payload: { letters: 'TI', number: '101' } }))
})
it('a held key fires once', () => {
  const { el, events } = bubble()
  fireEvent.keyDown(el, { key: 'Enter' }); fireEvent.keyDown(el, { key: 'Enter', repeat: true })
  expect(events).toHaveLength(1)
})
it('is an image, not a button, when not interactive', () => {
  const { el, events } = bubble({ interactive: false })
  fireEvent.click(el)
  expect(events).toEqual([]); expect(el).toHaveAttribute('role', 'img'); expect(el).not.toHaveAttribute('tabindex')
})
it('marks shared display and selection, and shortens long text but not its label', () => {
  const { el } = bubble({ letters: 'ABCDEFGH', sharedDisplay: true, selected: true })
  expect(el.querySelector('[data-part="shared"]')).not.toBeNull()
  expect(el).toHaveAttribute('data-selected', 'true')
  expect(el).toHaveTextContent('ABCDE…')
  expect(el).toHaveAttribute('aria-label', 'ABCDEFGH-101, shared display')
})
it('draws the selected ring inside the box without moving the bubble', () => {
  const circle = (el: HTMLElement) => el.querySelector('circle:not([data-part])')!.outerHTML
  const plain = bubble().el
  expect(plain.querySelector('[data-part="ring"]')).toBeNull()
  const before = circle(plain)
  cleanup()
  const selected = bubble({ selected: true }).el
  expect(selected.querySelector('[data-part="ring"]')).not.toBeNull()
  expect(circle(selected)).toBe(before)
})
