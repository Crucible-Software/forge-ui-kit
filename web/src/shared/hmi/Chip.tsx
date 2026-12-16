import React from 'react'
import './hmi.css'
import { AlarmMarkPriority } from '@/shared/alarmPriority'
import { ChipKind, CHIPS } from './chips'

export interface ChipProps {
  kind: ChipKind
  format: 'short' | 'long'
  /** Replaces the built-in text. */
  label?: string
  /** Border colour of a faulted chip. Other chips ignore it. */
  priority?: AlarmMarkPriority | null
}

/** One status chip, sized by the font size it inherits. */
export function Chip({ kind, format, label, priority }: ChipProps) {
  const chip = CHIPS[kind]
  const style =
    chip.look === 'alarm' && priority
      ? ({ '--chip-alarm': `var(--forge-hmi-alarm-${priority})` } as React.CSSProperties)
      : undefined
  return (
    <span className="forge-hmi-chip" data-kind={kind} data-look={chip.look} data-format={format} style={style}>
      {label || chip[format]}
    </span>
  )
}
