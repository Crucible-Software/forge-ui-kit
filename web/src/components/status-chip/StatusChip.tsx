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
import './status-chip.css'
import { parseAlarmPriority } from '@/shared/alarmPriority'
import { Chip } from '@/shared/hmi/Chip'
import { CHIPS, parseChip } from '@/shared/hmi/chips'
import { readText } from '@/shared/hmi/readText'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'
import { useHmiMode } from '@/shared/perspectiveTheme'

export const STATUS_CHIP_COMPONENT_TYPE = 'forge.ui.status-chip'

export interface StatusChipProps {
  kind: unknown
  format: string
  label: string
  priority: unknown
}

export function StatusChipComponent({ props, emit }: ComponentProps<StatusChipProps>) {
  const mode = useHmiMode()
  const kind = parseChip(props.kind)
  const emitted = emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-status-chip'] })
  if (!kind) return <div {...emitted} data-testid="forge-status-chip" />

  return (
    <div
      {...emitted}
      role="img"
      aria-label={props.label || CHIPS[kind].name}
      data-mode={mode}
      data-testid="forge-status-chip"
    >
      <Chip
        kind={kind}
        format={props.format === 'long' ? 'long' : 'short'}
        label={props.label}
        priority={parseAlarmPriority(props.priority)}
      />
    </div>
  )
}

export class StatusChipMeta implements ComponentMeta {
  getComponentType(): string {
    return STATUS_CHIP_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return StatusChipComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 110, height: 24 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): StatusChipProps {
    return {
      kind: tree.read('kind', null),
      format: tree.readString('format', 'short'),
      label: readText(tree, 'label'),
      priority: tree.read('priority', ''),
    }
  }
}
