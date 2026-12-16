import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createMockPerspectiveProps } from '@/test/mockPerspective'
import { formatValue, parseQuality } from '@/shared/hmi/values'
import { StatusIndicatorComponent, StatusIndicatorProps } from '@/components/status-indicator/StatusIndicator'
import { ValueReadoutComponent, ValueReadoutProps } from '@/components/value-readout/ValueReadout'

it.each([
  [undefined, 'good'], ['good', 'good'], ['Good', 'good'], ['Good_Unspecified', 'good'],
  ['Bad', 'bad'], ['Error_Configuration', 'bad'], ['Bad_NotFound', 'bad'], ['Bad_Stale', 'stale'], ['stale', 'stale'],
  ['Uncertain_LastKnownValue', 'uncertain'], [null, 'uncertain'], ['', 'uncertain'], [192, 'uncertain'], ['goodish?', 'uncertain'],
  // Ignition adds the diagnostic message, when there is one, in brackets
  ['Bad("no route")', 'bad'], ['Bad_Stale("last seen 10:02")', 'stale'], ['Error("line 1\nline 2")', 'bad'], ['Good("ok")', 'good'],
])('parseQuality(%o) is %s', (raw, q) => expect(parseQuality(raw)).toBe(q))
it.each([[null, '—'], [undefined, '—'], [{}, '—'], [0, '0'], [12.3456, '12.3456'], ['Open', 'Open'], [false, 'false'], ['', '']])(
  'formatValue(%o) is %s', (raw, out) => expect(formatValue(raw)).toBe(out))
const readout = (p: Partial<ValueReadoutProps>) => {
  const { componentProps } = createMockPerspectiveProps<ValueReadoutProps>({ label: 'Speed', value: 42.5, unit: 'rpm', quality: 'good', limitPriority: '', ...p })
  return render(<ValueReadoutComponent {...componentProps} />).getByTestId('forge-value-readout')
}
it('labels the value with its quality and limit', () => {
  expect(readout({})).toHaveAttribute('aria-label', 'Speed, 42.5 rpm'); cleanup()
  expect(readout({ quality: 'Bad_Stale', limitPriority: 'critical' })).toHaveAttribute('aria-label', 'Speed, 42.5 rpm, stale, priority 1 limit')
})
it('fills the box only for a limit, and marks an unreadable limit', () => {
  expect(readout({}).dataset.limit).toBeUndefined(); cleanup()
  expect(readout({ limitPriority: 'p3' }).dataset.limit).toBe('p3'); cleanup()
  expect(readout({ limitPriority: 3 }).dataset.limit).toBe('unknown')
})
it.each([['running', 'filled'], ['open', 'filled'], ['stopped', 'outline'], ['closed', 'outline'], ['transitioning', 'half'],
  ['outOfService', 'dashed'], ['interlocked', 'square'], [null, 'dotted'], ['nope', 'dotted']])('indicator %o is %s', (state, shape) => {
  const { componentProps } = createMockPerspectiveProps<StatusIndicatorProps>({ state, label: 'Feed' })
  expect(render(<StatusIndicatorComponent {...componentProps} />).getByTestId('forge-status-indicator').dataset.shape).toBe(shape)
})
