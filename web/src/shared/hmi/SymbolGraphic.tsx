import React, { useId } from 'react'
import './hmi.css'
import { DeviceState, Rotation, SymbolDrawing, SymbolKey, SYMBOLS } from './symbols'

const FILL: Readonly<Record<Exclude<DeviceState, 'outOfService'>, string>> = {
  running: 'var(--forge-hmi-running)',
  open: 'var(--forge-hmi-running)',
  stopped: 'var(--forge-hmi-stopped)',
  closed: 'var(--forge-hmi-stopped)',
  transitioning: 'var(--forge-hmi-transitioning)',
  unknown: 'none',
}

const DASH: Partial<Record<DeviceState, string>> = { outOfService: '3 2', unknown: '0.1 3' }

export interface SymbolGraphicProps {
  symbol: SymbolKey | null
  state: DeviceState
  rotation: Rotation
  /** Swaps left and right, before `rotation`. */
  mirror?: boolean
}

/** One device symbol, filling its parent. The outline stays 1.5 px at any size. */
export function SymbolGraphic({ symbol, state, rotation, mirror }: SymbolGraphicProps) {
  const hatchId = `forge-hmi-hatch-${useId().replace(/:/g, '')}`
  const drawing: SymbolDrawing | null = symbol && SYMBOLS[symbol]
  const live = drawing?.kind === 'device'
  const hatched = live && state === 'outOfService'
  const line = {
    fill: 'none',
    stroke: 'var(--forge-hmi-text)',
    strokeWidth: '1.5',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    strokeDasharray: live ? DASH[state] : undefined,
    vectorEffect: 'non-scaling-stroke',
  } as const

  return (
    <svg viewBox="0 0 24 24" className="forge-hmi-symbol" data-part="symbol" aria-hidden="true">
      {hatched && (
        <pattern id={hatchId} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="3" fill="var(--forge-hmi-stopped)" />
          <path d="M0 0V3" stroke="var(--forge-hmi-out-of-service)" strokeWidth="2" />
        </pattern>
      )}
      {drawing?.fixed && <path data-part="fixed" d={drawing.fixed} {...line} />}
      <g transform={`rotate(${rotation} 12 12)${mirror ? ' matrix(-1 0 0 1 24 0)' : ''}`}>
        <path
          data-part="fill"
          d={drawing ? drawing.fill : 'M4 4H20V20H4Z'}
          fillRule="evenodd"
          fill={
            !drawing
              ? 'var(--forge-hmi-paper)'
              : !live
                ? 'var(--forge-hmi-static)'
                : state === 'outOfService'
                  ? `url(#${hatchId})`
                  : FILL[state]
          }
        />
        <path data-part="outline" d={drawing ? drawing.outline : 'M4 4H20V20H4Z'} {...line} />
      </g>
      {!drawing && (
        <text x="12" y="16.2" fontSize="12" className="forge-hmi-question">
          ?
        </text>
      )}
      {live && state === 'unknown' && (
        <text x="21" y="23" fontSize="10" className="forge-hmi-question">
          ?
        </text>
      )}
    </svg>
  )
}
