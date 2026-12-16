import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createMockPerspectiveProps } from '@/test/mockPerspective'
import { CHIPS, layoutChips } from '@/shared/hmi/chips'
import { StatusChipComponent, StatusChipProps } from '@/components/status-chip/StatusChip'

it('has the 13 kinds with the agreed text', () => {
  expect(Object.fromEntries(Object.entries(CHIPS).map(([k, c]) => [k, [c.short, c.long]]))).toEqual({
    program: ['PRG', 'PROGRAM'], operator: ['OP', 'OPERATOR'], maintenance: ['MNT', 'MAINTENANCE'],
    override: ['OVR', 'OVERRIDE'], hand: ['HND', 'HAND'], auto: ['A', 'AUTO'], manual: ['M', 'MANUAL'],
    cascade: ['C', 'CASCADE'], interlocked: ['ILK', 'INTERLOCKED'], bypassed: ['BYP', 'BYPASSED'],
    forced: ['FRC', 'FORCED'], outOfService: ['OOS', 'OUT OF SERVICE'], faulted: ['FLT', 'FAULTED'],
  })
})
it('keeps every short tag to three letters, so three fit on a tile, and no two are one letter apart', () => {
  const tags = Object.values(CHIPS).map((c) => c.short)
  expect(tags.filter((tag) => tag.length > 3)).toEqual([])
  const letters = tags.filter((tag) => tag.length > 1)   // A, M and C are single letters by design
  const close = letters.flatMap((a, i) => letters.slice(i + 1)
    .filter((b) => a.length === b.length && [...a].filter((ch, at) => ch !== b[at]).length < 2).map((b) => `${a}/${b}`))
  expect(close).toEqual([])
  expect(new Set(tags).size).toBe(tags.length)
})
it.each([
  [['operator', 'interlocked'], ['operator', 'interlocked'], 0],
  [['auto', 'operator', 'interlocked'], ['auto', 'operator', 'interlocked'], 0],
  [['auto', 'operator', 'interlocked', 'bypassed'], ['interlocked', 'bypassed'], 2],
  [['program', 'forced', 'cascade', 'bypassed', 'auto'], ['forced', 'bypassed'], 3],
  [['operator', 'Operator ', 'nope', null, 'auto'], ['operator', 'auto'], 0],
  ['manual', ['manual'], 0], [null, [], 0], [undefined, [], 0], [{}, [], 0],
])('layoutChips(%o)', (raw, shown, more) => expect(layoutChips(raw)).toMatchObject({ shown, more }))
it('ranks every kind in the agreed order', () => {
  const rank = ['bypassed', 'forced', 'faulted', 'interlocked', 'outOfService', 'maintenance', 'hand', 'override', 'operator', 'manual', 'cascade', 'program', 'auto']
  for (let i = 0; i + 4 <= rank.length; i++)
    expect(layoutChips(rank.slice(i, i + 4).reverse()).shown).toEqual([rank[i + 1], rank[i]])
})
const chip = (p: Partial<StatusChipProps>) => {
  const { componentProps } = createMockPerspectiveProps<StatusChipProps>({ kind: 'auto', format: 'short', label: '', priority: '', ...p })
  return render(<StatusChipComponent {...componentProps} />).getByTestId('forge-status-chip')
}
it('shows short, long and replaced text', () => {
  expect(chip({ kind: 'operator' })).toHaveTextContent(/^OP$/); cleanup()
  expect(chip({ kind: 'operator', format: 'long' })).toHaveTextContent(/^OPERATOR$/); cleanup()
  expect(chip({ kind: 'operator', label: 'BEDIENER' })).toHaveTextContent(/^BEDIENER$/)
})
it('an unrecognised kind draws nothing', () => expect(chip({ kind: 'nope' })).toBeEmptyDOMElement())
it('only a faulted chip takes the alarm colour', () => {
  const border = (el: HTMLElement) => (el.querySelector('.forge-hmi-chip') as HTMLElement).style.getPropertyValue('--chip-alarm')
  expect(border(chip({ kind: 'faulted', priority: 'high' }))).toBe('var(--forge-hmi-alarm-p2)'); cleanup()
  expect(border(chip({ kind: 'faulted', priority: 2 }))).toBe('var(--forge-hmi-alarm-unknown)'); cleanup()
  expect(border(chip({ kind: 'operator', priority: 'high' }))).toBe('')
})
