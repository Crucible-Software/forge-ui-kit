import React from 'react'
import {
  AbstractUIElementStore,
  ComponentMeta,
  ComponentProps,
  ComponentStoreDelegate,
  PComponent,
  PropertyTree,
} from '@inductiveautomation/perspective-client'
import '@/shared/theme.css'
import '@/shared/hmi/hmi.css'
import './status-indicator.css'
import { oneOf } from '@/shared/hmi/oneOf'
import { DeviceState, parseState, STATE_LABEL } from '@/shared/hmi/symbols'
import { readText } from '@/shared/hmi/readText'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'

export const STATUS_INDICATOR_COMPONENT_TYPE = 'forge.ui.status-indicator'

export interface StatusIndicatorProps {
  state: unknown
  label: string
}

type IndicatorState = DeviceState | 'interlocked'

const SHAPE: Readonly<Record<IndicatorState, string>> = {
  running: 'filled',
  open: 'filled',
  stopped: 'outline',
  closed: 'outline',
  transitioning: 'half',
  outOfService: 'dashed',
  unknown: 'dotted',
  interlocked: 'square',
}
const DASH: Partial<Record<string, string>> = { dashed: '3.2 2', dotted: '0.1 2.5' }

export function StatusIndicatorComponent({ props, emit }: ComponentProps<StatusIndicatorProps>) {
  const state: IndicatorState = oneOf(props.state, ['interlocked'] as const) ?? parseState(props.state)
  const stateText = state === 'interlocked' ? 'Interlocked' : STATE_LABEL[state]
  const shape = SHAPE[state]

  return (
    <div
      {...emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-indicator'] })}
      role="img"
      aria-label={[props.label, stateText].filter(Boolean).join(', ')}
      data-shape={shape}
      data-testid="forge-status-indicator"
    >
      <svg viewBox="0 0 14 14" className="forge-hmi-indicator-mark" aria-hidden="true">
        {shape === 'square' ? (
          <rect x="1.5" y="1.5" width="11" height="11" fill="currentColor" />
        ) : (
          <circle
            cx="7"
            cy="7"
            r="5.5"
            fill={shape === 'filled' ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap={shape === 'dotted' ? 'round' : 'butt'}
            strokeDasharray={DASH[shape]}
          />
        )}
        {shape === 'half' && <path d="M7 1.5A5.5 5.5 0 0 1 7 12.5Z" fill="currentColor" />}
      </svg>
      {props.label && (
        <span className="forge-hmi-indicator-label" aria-hidden="true">
          {props.label}
        </span>
      )}
    </div>
  )
}

export class StatusIndicatorMeta implements ComponentMeta {
  getComponentType(): string {
    return STATUS_INDICATOR_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return StatusIndicatorComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 120, height: 24 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): StatusIndicatorProps {
    return {
      state: tree.read('state', null),
      label: readText(tree, 'label'),
    }
  }
}
