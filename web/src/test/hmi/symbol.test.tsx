import { readFileSync } from 'fs'
import { resolve } from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createMockPerspectiveProps } from '@/test/mockPerspective'
import { SymbolGraphic } from '@/shared/hmi/SymbolGraphic'
import {
  DeviceState,
  parseRotation,
  parseState,
  parseSymbol,
  STATE_LABEL,
  symbolLabel,
  SymbolKey,
  SYMBOLS,
} from '@/shared/hmi/symbols'
import { DeviceSymbolComponent, DeviceSymbolMeta, DeviceSymbolProps } from '@/components/device-symbol/DeviceSymbol'
import { DeviceTileComponent, DeviceTileMeta } from '@/components/device-tile/DeviceTile'

const DEVICES = [
  'pump', 'motor', 'valve', 'controlValve', 'rotaryValve', 'agitator', 'conveyor', 'hammerMill',
  'fan', 'compressor', 'heater', 'ballValve', 'butterflyValve', 'threeWayValve',
  'bucketElevator', 'screwConveyor', 'dragConveyor', 'slideGate', 'diverter', 'distributor',
  'dryer', 'screener', 'rollerMill', 'dustCollector',
]
const STATIC = [
  'reliefValve', 'agitatedVessel', 'column', 'condenser', 'scale', 'silo',
  'checkValve', 'tank', 'vessel', 'heatExchanger', 'filter', 'cyclone',
  'grainBin', 'hopper', 'receivingPit', 'truckScale', 'truck', 'railcar',
]
const keys = (kind: string) => Object.entries(SYMBOLS).filter(([, s]) => s.kind === kind).map(([key]) => key)
it('has 24 symbols with a state and 18 static ones', () => {
  expect(keys('device').sort()).toEqual([...DEVICES].sort())
  expect(keys('static').sort()).toEqual([...STATIC].sort())
})
it.each(['device-symbol', 'device-tile'])('the %s schema offers every symbol in the Designer', (key) => {
  const path = resolve(__dirname, `../../../../common/src/main/resources/schemas/components/forge.ui.${key}/props.json`)
  expect(JSON.parse(readFileSync(path, 'utf8')).properties.symbol.enum).toEqual([...Object.keys(SYMBOLS), null])
})
it.each([['RUNNING ', 'running'], ['outofservice', 'outOfService'], ['Closed', 'closed'],
  [null, 'unknown'], [undefined, 'unknown'], ['', 'unknown'], [true, 'unknown'], [1, 'unknown'], [{}, 'unknown'], ['tripped', 'unknown']])(
  'parseState(%o) is %s', (raw, out) => expect(parseState(raw)).toBe(out))
it.each([['controlvalve', 'controlValve'], ['constructor', null], ['boiler', null], [null, null]])(
  'parseSymbol(%o) is %s', (raw, out) => expect(parseSymbol(raw)).toBe(out))
it.each([[90, 90], ['270', 270], [-90, 270], [360, 0], [45, 0], [null, 0], ['x', 0]])(
  'parseRotation(%o) is %d', (raw, out) => expect(parseRotation(raw)).toBe(out))

const FILL = { running: 'running', open: 'running', stopped: 'stopped', closed: 'stopped', transitioning: 'transitioning' } as const
it.each(Object.entries(FILL))('state %s fills with %s', (state, role) => {
  const { container } = render(<SymbolGraphic symbol="pump" state={state as DeviceState} rotation={0} />)
  expect(container.querySelector('[data-part="fill"]')).toHaveAttribute('fill', `var(--forge-hmi-${role})`)
})
it('out of service is hatched with a dashed outline', () => {
  const { container } = render(<SymbolGraphic symbol="valve" state="outOfService" rotation={0} />)
  expect(container.querySelector('[data-part="fill"]')!.getAttribute('fill')).toMatch(/^url\(#/)
  expect(container.querySelector('[data-part="outline"]')).toHaveAttribute('stroke-dasharray', '3 2')
})
it('unknown has no fill, a dotted outline and an upright ?', () => {
  const { container } = render(<SymbolGraphic symbol="valve" state="unknown" rotation={180} />)
  expect(container.querySelector('[data-part="fill"]')).toHaveAttribute('fill', 'none')
  expect(container.querySelector('text')).toHaveTextContent('?')
  expect(container.querySelector('text')!.closest('[transform]')).toBeNull()
})
it('two hatched symbols do not share a pattern id', () => {
  const g = <SymbolGraphic symbol="pump" state="outOfService" rotation={0} />
  const ids = [...render(<>{g}{g}</>).container.querySelectorAll('pattern')].map((p) => p.id)
  expect(new Set(ids).size).toBe(2)
})
it.each(Object.keys(SYMBOLS) as SymbolKey[])('%s rotates about its centre in every state without throwing', (symbol) => {
  for (const state of Object.keys(STATE_LABEL) as DeviceState[]) {
    const { container, unmount } = render(<SymbolGraphic symbol={symbol} state={state} rotation={90} />)
    expect(container.querySelector('g')).toHaveAttribute('transform', 'rotate(90 12 12)')
    if (SYMBOLS[symbol].kind === 'static') {
      expect(container.querySelector('[data-part="fill"]')).toHaveAttribute('fill', 'var(--forge-hmi-static)')
      expect(container.querySelector('text')).toBeNull()
    }
    unmount()
  }
})
it.each(['pump', 'motor'] as const)('%s keeps its feet or letter upright while the rest turns', (symbol) => {
  const { container } = render(<SymbolGraphic symbol={symbol} state="outOfService" rotation={90} mirror />)
  const fixed = container.querySelector('[data-part="fixed"]')!
  expect(fixed.closest('[transform]')).toBeNull()
  expect(fixed).toHaveAttribute('stroke-dasharray', '3 2')
  // the body is drawn over the fixed part, so a pump discharge pointing down hides the feet
  expect(fixed.compareDocumentPosition(container.querySelector('[data-part="fill"]')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
})
it('mirror swaps left and right before the symbol turns', () => {
  const { container } = render(<SymbolGraphic symbol="fan" state="running" rotation={90} mirror />)
  expect(container.querySelector('g')).toHaveAttribute('transform', 'rotate(90 12 12) matrix(-1 0 0 1 24 0)')
})
it.each([['device-symbol', DeviceSymbolMeta, DeviceSymbolComponent], ['device-tile', DeviceTileMeta, DeviceTileComponent]] as const)(
  '%s has a mirror prop, off by default', (key, Meta, Component) => {
  const path = resolve(__dirname, `../../../../common/src/main/resources/schemas/components/forge.ui.${key}/props.json`)
  expect(JSON.parse(readFileSync(path, 'utf8')).properties.mirror).toEqual({ type: 'boolean', default: false })
  const tree = (over: Record<string, unknown>) => {
    const read = (name: string, d: unknown) => over[name] ?? d
    return { read, readString: read, readBoolean: read } as never
  }
  const turned = (over: Record<string, unknown>) => {
    const { componentProps } = createMockPerspectiveProps(new Meta().getPropsReducer(tree({ symbol: 'fan', ...over })) as never)
    const { container, unmount } = render(React.createElement(Component as React.FC<any>, componentProps))
    const transform = container.querySelector('svg g')!.getAttribute('transform')
    unmount()
    return transform
  }
  expect(turned({})).toBe('rotate(0 12 12)')
  expect(turned({ mirror: true })).toBe('rotate(0 12 12) matrix(-1 0 0 1 24 0)')
})
it('an unrecognised symbol is an outlined square with ?', () => {
  const { componentProps } = createMockPerspectiveProps<DeviceSymbolProps>({ symbol: 'boiler', state: 'running', rotation: 0, mirror: false })
  render(<DeviceSymbolComponent {...componentProps} />)
  const el = screen.getByTestId('forge-device-symbol')
  expect(el).toHaveTextContent('?')
  expect(el).toHaveAttribute('aria-label', 'Unknown device, Running')
})
it('a static symbol does not announce a state', () => expect(symbolLabel('column', 'running')).toBe('Column'))
