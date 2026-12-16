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
import './value-readout.css'
import { AlarmMarkPriority, onAlarm, parseAlarmPriority } from '@/shared/alarmPriority'
import { formatValue, parseQuality, qualityLabel } from '@/shared/hmi/values'
import { readText } from '@/shared/hmi/readText'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'

export const VALUE_READOUT_COMPONENT_TYPE = 'forge.ui.value-readout'

export interface ValueReadoutProps {
  label: string
  value: unknown
  unit: string
  quality: unknown
  limitPriority: unknown
}

/** Fills the plate with the limit's colour. The hatch moves away from the text colour, so contrast only improves. */
function limitStyle(limit: AlarmMarkPriority | null): React.CSSProperties | undefined {
  if (!limit || limit === 'unknown') return undefined
  const ink = onAlarm(limit)
  const fill = `var(--forge-hmi-alarm-${limit})`
  const text = `var(--forge-hmi-on-alarm-${ink})`
  return {
    '--plate-bg': fill,
    '--plate-ink': text,
    '--plate-ink2': text,
    '--plate-strike': text,
    '--plate-dots': text,
    '--plate-hatch': `color-mix(in srgb, ${fill} 75%, ${ink === 'light' ? 'black' : 'white'})`,
  } as React.CSSProperties
}

function limitLabel(limit: AlarmMarkPriority | null): string {
  if (!limit) return ''
  if (limit === 'unknown') return 'limit of unknown priority'
  return limit === 'diagnostic' ? 'diagnostic limit' : `priority ${limit.slice(1)} limit`
}

export function ValueReadoutComponent({ props, emit }: ComponentProps<ValueReadoutProps>) {
  const quality = parseQuality(props.quality)
  const limit = parseAlarmPriority(props.limitPriority)
  const value = formatValue(props.value)
  const reading = [value, props.unit].filter(Boolean).join(' ')

  return (
    <div
      {...emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-readout'] })}
      role="img"
      aria-label={[props.label, reading, qualityLabel(quality), limitLabel(limit)].filter(Boolean).join(', ')}
      data-limit={limit ?? undefined}
      data-testid="forge-value-readout"
    >
      {props.label && (
        <span className="forge-hmi-readout-label" aria-hidden="true">
          {props.label}
        </span>
      )}
      <span
        className="forge-hmi-plate forge-hmi-readout-box"
        data-quality={quality}
        style={limitStyle(limit)}
        aria-hidden="true"
      >
        <span className="forge-hmi-num">{value}</span>
        {props.unit && <span className="forge-hmi-unit">{props.unit}</span>}
      </span>
    </div>
  )
}

export class ValueReadoutMeta implements ComponentMeta {
  getComponentType(): string {
    return VALUE_READOUT_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return ValueReadoutComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 120, height: 52 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): ValueReadoutProps {
    return {
      label: readText(tree, 'label'),
      value: tree.read('value', null),
      unit: readText(tree, 'unit'),
      quality: tree.read('quality', undefined),
      limitPriority: tree.read('limitPriority', ''),
    }
  }
}
