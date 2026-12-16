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
import './alarm-mark.css'
import { AlarmMark } from '@/shared/AlarmMark'
import { alarmLabel, parseAlarm } from '@/shared/alarmPriority'
import { readText } from '@/shared/hmi/readText'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'

export const ALARM_MARK_COMPONENT_TYPE = 'forge.ui.alarm-mark'

export interface AlarmMarkProps {
  priority: unknown
  state: unknown
  note: string
}

export function AlarmMarkComponent({ props, emit }: ComponentProps<AlarmMarkProps>) {
  const alarm = parseAlarm(props.priority, props.state)
  const emitted = emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-alarm'] })
  if (!alarm) return <div {...emitted} data-testid="forge-alarm-mark" />

  return (
    <div
      {...emitted}
      role="img"
      aria-label={[alarmLabel(alarm), props.note].filter(Boolean).join(', ')}
      data-testid="forge-alarm-mark"
    >
      <span aria-hidden="true">
        <AlarmMark priority={alarm.priority} state={alarm.state} />
      </span>
      {props.note && (
        <span className="forge-hmi-alarm-note" aria-hidden="true">
          {props.note}
        </span>
      )}
    </div>
  )
}

export class AlarmMarkMeta implements ComponentMeta {
  getComponentType(): string {
    return ALARM_MARK_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return AlarmMarkComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 120, height: 28 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): AlarmMarkProps {
    return {
      priority: tree.read('priority', ''),
      state: tree.read('state', ''),
      note: readText(tree, 'note'),
    }
  }
}
