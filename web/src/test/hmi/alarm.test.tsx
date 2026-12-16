import React from 'react'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { cleanup, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createMockPerspectiveProps } from '@/test/mockPerspective'
import { AlarmMark } from '@/shared/AlarmMark'
import { alarmLabel, parseAlarm, parseAlarmProp } from '@/shared/alarmPriority'
import { AlarmMarkComponent, AlarmMarkProps } from '@/components/alarm-mark/AlarmMarkComponent'

const alarmCss = readFileSync(resolve(__dirname, '../../shared/alarm-mark.css'), 'utf8')

it.each([
  ['p1', 'ackActive', { priority: 'p1', state: 'ackActive' }],
  [' Critical ', 'UNACKCLEARED', { priority: 'p1', state: 'unackCleared' }],
  ['high', null, { priority: 'p2', state: 'unackActive' }],
  ['high', 'nonsense', { priority: 'p2', state: 'unackActive' }],
  [4, 'ackActive', { priority: 'unknown', state: 'ackActive' }],
  [0, undefined, { priority: 'unknown', state: 'unackActive' }],
  ['severe', 'ackActive', { priority: 'unknown', state: 'ackActive' }],
  ['', 'ackActive', null], ['  ', 'ackActive', null], [null, 'unackActive', null], [undefined, 'unackActive', null],
])('parseAlarm(%o, %o)', (p, s, out) => expect(parseAlarm(p, s)).toEqual(out))

it('a bare string or number in the alarm prop is never lost', () => {
  expect(parseAlarmProp('high')).toEqual({ priority: 'p2', state: 'unackActive' })
  expect(parseAlarmProp(3)).toEqual({ priority: 'unknown', state: 'unackActive' })
  expect(parseAlarmProp(null)).toBeNull()
  expect(parseAlarmProp({})).toBeNull()
})

it('an alarm in the wrong shape is never lost', () => {
  const unknown = { priority: 'unknown', state: 'unackActive' }
  expect(parseAlarmProp(['high'])).toEqual({ priority: 'p2', state: 'unackActive' })
  expect(parseAlarmProp([{ priority: 'high', state: 'ackActive' }])).toEqual({ priority: 'p2', state: 'ackActive' })
  expect(parseAlarmProp(['low', 'critical'])).toEqual(unknown)
  expect(parseAlarmProp({ Priority: 'High' })).toEqual(unknown)
  // no alarm: an empty list, an empty priority, or a priority binding that has not delivered yet
  for (const none of [[], [null], [''], { priority: '' }, { state: 'unackActive' }]) expect(parseAlarmProp(none)).toBeNull()
})

it.each([
  [{ priority: 'p1', state: 'unackActive' }, 'Priority 1 alarm, unacknowledged'],
  [{ priority: 'p2', state: 'ackActive' }, 'Priority 2 alarm, acknowledged'],
  [{ priority: 'p3', state: 'unackCleared' }, 'Priority 3 alarm, cleared, unacknowledged'],
  [{ priority: 'p4', state: 'shelved' }, 'Priority 4 alarm, shelved'],
  [{ priority: 'diagnostic', state: 'suppressed' }, 'Diagnostic alarm, suppressed'],
  [{ priority: 'unknown', state: 'ackActive' }, 'Alarm of unknown priority, acknowledged'],
] as const)('alarmLabel(%o)', (a, text) => expect(alarmLabel(a)).toBe(text))

it('keeps the Side Nav wording and classes for existing callers', () => {
  const { container } = render(<AlarmMark priority="p1" count={3} unack />)
  const wrap = container.querySelector('.forge-sidenav-alarm-wrap')!
  expect(wrap).toHaveClass('is-unack')
  expect(wrap).toHaveAttribute('aria-label', 'Priority 1, 3 active, unacknowledged')
  expect(wrap.querySelector('polygon')).toHaveAttribute('fill', 'var(--forge-hmi-alarm-p1)')
})
it.each([['unackActive', true], ['ackActive', false], ['unackCleared', true], ['shelved', false], ['suppressed', false]] as const)(
  'only unacknowledged blinks: %s', (state, blinks) => {
    const { container } = render(<AlarmMark priority="p2" state={state} />)
    expect(container.firstElementChild!.classList.contains('is-unack')).toBe(blinks)
  })
it('draws cleared as an outline, shelved in grey, and unknown as ?', () => {
  const fill = (el: HTMLElement) => el.querySelector('svg')!.firstElementChild!.getAttribute('fill')
  expect(fill(render(<AlarmMark priority="p2" state="unackCleared" />).container)).toBe('var(--forge-hmi-paper)')
  expect(fill(render(<AlarmMark priority="p1" state="shelved" />).container)).toBe('var(--forge-hmi-alarm-inactive)')
  expect(render(<AlarmMark priority="unknown" state="ackActive" />).container).toHaveTextContent('?')
})
it('the component shows nothing without an alarm, and its note beside the mark with one', () => {
  const mount = (p: AlarmMarkProps) =>
    render(<AlarmMarkComponent {...createMockPerspectiveProps(p).componentProps} />).getByTestId('forge-alarm-mark')
  expect(mount({ priority: null, state: 'unackActive', note: 'x' })).toBeEmptyDOMElement()
  cleanup()
  const el = mount({ priority: 'p4', state: 'shelved', note: '12 min left' })
  expect(el).toHaveTextContent('12 min left')
  expect(el).toHaveAttribute('aria-label', 'Priority 4 alarm, shelved, 12 min left')
})
it('reduced motion stops the blink and adds a ring', () => {
  const reduced = alarmCss.slice(alarmCss.indexOf('prefers-reduced-motion'))
  expect(reduced).toMatch(/animation:\s*none/)
  expect(reduced).toMatch(/outline:/)
})
