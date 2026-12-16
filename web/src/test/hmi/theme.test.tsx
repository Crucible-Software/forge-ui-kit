import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { detectPerspectiveThemeMode, useHmiMode } from '@/shared/perspectiveTheme'

const Probe = () => <i data-testid="m">{useHmiMode()}</i>
afterEach(() => { document.body.style.backgroundColor = ''; document.head.querySelectorAll('link').forEach((l) => l.remove()) })

it('changes mode when Perspective swaps the theme link', () => {
  document.body.style.backgroundColor = 'rgb(250, 250, 250)'
  render(<Probe />)
  expect(screen.getByTestId('m')).toHaveTextContent('light')
  const link = document.head.appendChild(document.createElement('link'))
  document.body.style.backgroundColor = 'rgb(22, 22, 22)'
  act(() => { link.dispatchEvent(new Event('load')) })
  expect(screen.getByTestId('m')).toHaveTextContent('dark')
})
it('reads the page when the element itself is transparent', () => {
  const el = document.body.appendChild(document.createElement('div'))
  document.body.style.backgroundColor = 'rgb(22, 22, 22)'
  expect(detectPerspectiveThemeMode(el)).toBe('dark')
  el.style.backgroundColor = 'rgb(250, 250, 250)'
  expect(detectPerspectiveThemeMode(el)).toBe('light')
  el.remove()
})
it('uses one observer for 300 components and cleans up', () => {
  const disconnect = vi.fn()
  const Observer = vi.fn(function () { return { observe: vi.fn(), disconnect } })
  vi.stubGlobal('MutationObserver', Observer)
  const { unmount } = render(<>{Array.from({ length: 300 }, (_, i) => <Probe key={i} />)}</>)
  expect(Observer).toHaveBeenCalledTimes(1)
  unmount()
  expect(disconnect).toHaveBeenCalledTimes(1)
  vi.unstubAllGlobals()
})
