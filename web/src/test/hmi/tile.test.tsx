import React from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { createMockPerspectiveProps } from '@/test/mockPerspective'
import { DeviceTileComponent, DeviceTileMeta, DeviceTileProps } from '@/components/device-tile/DeviceTile'

const base: DeviceTileProps = { symbol: 'valve', state: 'open', rotation: 0, mirror: false, variant: 'tile', chips: [], alarm: null, tag: 'XV-201', value: 'Open', unit: '', quality: 'good', readout: 'below', interactive: false, selected: false }
const tile = (p: Partial<DeviceTileProps> = {}) => {
  const h = createMockPerspectiveProps<DeviceTileProps>({ ...base, ...p })
  const el = render(<DeviceTileComponent {...h.componentProps} />).getByTestId('forge-device-tile')
  return { el, events: h.events, part: (n: string) => el.querySelector<HTMLElement>(`[data-part="${n}"]`) }
}
const geometry = (t: ReturnType<typeof tile>) => {
  const s = t.part('stage')!
  return [s.className, s.getAttribute('style'), s.dataset.readout, s.dataset.variant, t.part('tile')!.className, t.part('tile')!.getAttribute('style')]
}
it('live props never change the geometry', () => {
  const before = geometry(tile()); cleanup()
  for (const live of [
    { state: null }, { state: 'running' }, { chips: ['program', 'override', 'maintenance', 'bypassed'] }, { alarm: { priority: 'p1', state: 'unackActive' } },
    { tag: 'A very long tag name that will not fit' }, { tag: '', value: '' }, { value: null }, { quality: 'bad' }, { selected: true },
  ]) { expect(geometry(tile(live))).toEqual(before); cleanup() }
})
it('reads everything out in one label', () => {
  expect(tile({ symbol: 'pump', state: 'running', tag: 'P-101', value: 42.5, unit: 'rpm', quality: 'stale',
    chips: ['operator', 'interlocked', 'auto', 'forced'], alarm: { priority: 'p2', state: 'unackActive' } }).part('tile')!.closest('[aria-label]'))
    .toHaveAttribute('aria-label', 'P-101, Pump, Running, Operator, Interlocked, Auto, Forced, Priority 2 alarm, unacknowledged, 42.5 rpm, stale')
})
it('shows two chips and a count when there are more than three', () => {
  expect([...tile({ chips: ['operator', 'interlocked', 'auto', 'forced'] }).part('chips')!.children].map((c) => c.textContent)).toEqual(['ILK', 'FRC', '+2'])
})
it.each([['unackActive', true, true], ['ackActive', true, false], ['unackCleared', false, false], ['shelved', false, false], ['suppressed', false, false]])(
  'alarm %s: frame %s, blinking %s', (state, frame, blink) => {
    const t = tile({ alarm: { priority: 'p1', state } })
    expect(t.part('alarm-frame') !== null).toBe(frame)
    expect(t.part('alarm-frame')?.classList.contains('is-unack') ?? false).toBe(blink)
    expect(t.el.querySelector('.forge-sidenav-alarm-svg')).not.toBeNull()
  })
it('an alarm with an unreadable priority still shows, on tiles and lines', () => {
  for (const variant of ['tile', 'line']) {
    const t = tile({ variant, alarm: { priority: 4, state: 'ackActive' } })
    expect(t.part('alarm-frame')).toHaveStyle({ '--frame': 'var(--forge-hmi-alarm-unknown)' }); cleanup()
  }
})
it('a null value is a dash, an unset value leaves only the tag, and none hides the readout', () => {
  expect(tile({ value: null }).part('readout')).toHaveTextContent('XV-201—'); cleanup()
  expect(tile({ value: '' }).part('readout')).toHaveTextContent(/^XV-201$/); cleanup()
  expect(tile({ readout: 'none' }).part('readout')).toBeNull()
})
it('survives nulls everywhere', () => {
  const t = tile({ symbol: null, state: null, rotation: null, chips: null, alarm: null, value: null, quality: null, tag: null as never, unit: null as never })
  expect(t.el).toHaveTextContent('?')
})
it('fires onClick once with its identity, only when interactive', () => {
  const on = tile({ interactive: true, state: 'OPEN' })
  fireEvent.click(on.part('tile')!)
  expect(on.events).toEqual([{ name: 'onClick', payload: { symbol: 'valve', tag: 'XV-201', state: 'open' } }]); cleanup()
  const off = tile(); fireEvent.click(off.part('tile')!); expect(off.events).toEqual([])
})
it('300 tiles start no timers', () => {
  const spies = (['setInterval', 'setTimeout', 'requestAnimationFrame'] as const).map((f) => vi.spyOn(window, f))
  const { componentProps } = createMockPerspectiveProps<DeviceTileProps>({ ...base, alarm: { priority: 'p1', state: 'unackActive' } })
  render(<>{Array.from({ length: 300 }, (_, i) => <DeviceTileComponent key={i} {...componentProps} />)}</>)
  spies.forEach((s) => expect(s).not.toHaveBeenCalled())
})
it('the reducer keeps null apart from missing', () => {
  const read = (path: string, d: unknown) => (path === 'state' || path === 'quality' ? null : d)
  const tree = { read, readString: read, readBoolean: read, readArray: read, readObject: read, readNumber: read } as never
  expect(new DeviceTileMeta().getPropsReducer(tree)).toMatchObject({ state: null, quality: null, value: '' })
})

