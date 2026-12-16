import { expect, it } from 'vitest'
import { contrast, css, resolveToken } from './palette'

const CASES = [
  { theme: 'light' }, { theme: 'dark' },
  { theme: 'light', palette: 'colour-safe' }, { theme: 'dark', palette: 'colour-safe' },
  { theme: 'light', palette: 'high-contrast' }, { theme: 'dark', palette: 'high-contrast' },
] as const
const PAIRS = [
  ['text', 'paper'], ['text2', 'paper'], ['paper', 'text'], ['text', 'panel'], ['text2', 'panel'],
  ['bypass', 'paper'], ['paper', 'bypass'], ['forced', 'paper'], ['maintenance', 'paper'],
  ['on-alarm-light', 'alarm-p1'], ['on-alarm-dark', 'alarm-p2'], ['on-alarm-dark', 'alarm-p3'],
  ['on-alarm-light', 'alarm-p4'], ['on-alarm-dark', 'alarm-diagnostic'], ['on-alarm-dark', 'alarm-inactive'],
  ['text', 'hatch-line'], ['text2', 'hatch-line'],
]
it.each(CASES)('every text pair is at least 4.5:1 in %o', (c) => {
  for (const [fg, bg] of PAIRS)
    expect(contrast(resolveToken(fg, c), resolveToken(bg, c)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
})
it('alarm colours are the same in light and dark and ignore --error, --warning and --info', () => {
  for (const theme of ['light', 'dark'] as const)
    expect(['p1', 'p2', 'p3', 'p4', 'diagnostic'].map((p) => resolveToken(`alarm-${p}`, { theme })))
      .toEqual(['#D50000', '#FF7A00', '#FFD600', '#B400B4', '#5DA9E9'])
})
it('bypass differs by mode, and forced and maintenance follow it', () => {
  expect(resolveToken('bypass', { theme: 'light' })).toBe('#B400B4')
  expect(resolveToken('bypass', { theme: 'dark' })).toBe('#F590F5')
  expect(resolveToken('forced', { theme: 'dark' })).toBe('#F590F5')
  expect(resolveToken('bypass', { theme: 'light', palette: 'colour-safe' })).toBe('#0072B2')
  expect(resolveToken('bypass', { theme: 'dark', palette: 'colour-safe' })).toBe('#56B4E9')
  expect(resolveToken('bypass', { theme: 'dark', palette: 'high-contrast' })).toBe('#B400B4')
})
it('high contrast is a light palette even under a dark theme', () => {
  const o = { theme: 'dark', palette: 'high-contrast' } as const
  expect(['text', 'text2', 'paper', 'panel', 'border', 'running', 'stopped', 'transitioning', 'out-of-service', 'static'].map((n) => resolveToken(n, o)))
    .toEqual(['#000000', '#1A1A1A', '#FFFFFF', '#FFFFFF', '#5A5A5A', '#1A1A1A', '#FFFFFF', '#8C8C8C', '#C8C8C8', '#CFCFCF'])
  for (const v of ['--hmi-chrome-bg: #FFFFFF', '--hmi-chrome-fg: #000000', '--hmi-surface-inset: #EAEAEA', '--hmi-border-panel: #5A5A5A'])
    expect(css).toContain(v)
})
it('every hmi utility class has both the .psc- and the plain selector', () => {
  for (const c of ['card', 'card-raised', 'card-alarm-p1', 'card-alarm-p2', 'card-alarm-p3', 'card-alarm-p4', 'colour-safe', 'high-contrast'])
    expect(css).toMatch(new RegExp(`\\.psc-fg-hmi-${c}\\b[^{]*\\.fg-hmi-${c}\\b`))
})
