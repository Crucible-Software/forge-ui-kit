import React from 'react'
import '@/shared/alarm-mark.css'
import { AlarmMarkPriority, AlarmMarkState } from './alarmPriority'

export interface AlarmMarkProps {
  priority: AlarmMarkPriority
  count?: number
  unack?: boolean
  /** Defaults to active, acknowledged or not according to `unack`. */
  state?: AlarmMarkState
  compact?: boolean
  size?: number
  showCount?: boolean
}

const LABEL: Readonly<Record<AlarmMarkPriority, string>> = {
  p1: '1',
  p2: '2',
  p3: '3',
  p4: '4',
  diagnostic: 'D',
  unknown: '?',
}

const softEdge = (pct: number) => `color-mix(in srgb, var(--forge-hmi-on-alarm-dark) ${pct}%, transparent)`

/**
 * ISA-18.2 / ISA-101 redundant shape + priority-number + color alarm mark:
 *   P1: Triangle (1) — light text on P1 fill
 *   P2: Diamond (2) — dark text on P2 fill
 *   P3: Circle with dark outline (3) — dark text on P3 fill
 *   P4: Square (4) — light text on P4 fill
 *   Diagnostic: Square (D) — dark text on Diagnostic fill
 *   Unknown: Square (?) — outline in the text color, for a priority that could not be read
 *
 * Cleared but unacknowledged is an outline; shelved and suppressed are grey.
 * Only blinks while unacknowledged (at `var(--hmi-motion-blinkUnack, 500ms)`). Under
 * `prefers-reduced-motion` a ring replaces the blink.
 */
export const AlarmMark: React.FC<AlarmMarkProps> = ({
  priority,
  count,
  unack: unackProp,
  state = unackProp ? 'unackActive' : 'ackActive',
  compact,
  size: explicitSize,
  showCount = true,
}) => {
  const size = explicitSize ?? (compact ? 16 : 18)
  const label = LABEL[priority]
  const unack = state === 'unackActive' || state === 'unackCleared'
  const inactive = state === 'shelved' || state === 'suppressed'
  const hollow = !inactive && (state === 'unackCleared' || priority === 'unknown')
  const color = `var(--forge-hmi-alarm-${priority})`

  const fill = inactive ? 'var(--forge-hmi-alarm-inactive)' : hollow ? 'var(--forge-hmi-paper)' : color
  // Per ISA-101 contrast rules: light on P1 & P4, dark on P2, P3, and diagnostic
  const textColor = hollow
    ? 'var(--forge-hmi-text)'
    : !inactive && (priority === 'p1' || priority === 'p4')
      ? 'var(--forge-hmi-on-alarm-light)'
      : 'var(--forge-hmi-on-alarm-dark)'
  const edge = (stroke: string, strokeWidth: string) =>
    hollow ? { fill, stroke: color, strokeWidth: '2', strokeLinejoin: 'round' as const } : { fill, stroke, strokeWidth }

  return (
    <span
      className={`forge-sidenav-alarm-wrap ${unack ? 'is-unack' : ''}`}
      aria-label={`Priority ${label}${typeof count === 'number' && count > 0 ? `, ${count} active` : ''}${unack ? ', unacknowledged' : ''}`}
      data-priority={priority}
      data-unack={unack ? 'true' : 'false'}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        className="forge-sidenav-alarm-svg"
        aria-hidden="true"
      >
        {priority === 'p1' && <polygon points="10,1.5 18.8,17.5 1.2,17.5" {...edge(softEdge(28), '1')} />}
        {priority === 'p2' && <polygon points="10,1.2 18.8,10 10,18.8 1.2,10" {...edge(softEdge(35), '1')} />}
        {priority === 'p3' && <circle cx="10" cy="10" r="8.2" {...edge('var(--forge-hmi-on-alarm-dark)', '1.4')} />}
        {(priority === 'p4' || priority === 'diagnostic' || priority === 'unknown') && (
          <rect x="2" y="2" width="16" height="16" rx="2.5" {...edge(softEdge(32), '1')} />
        )}
        <text
          x="10"
          y={priority === 'p1' ? '14.4' : '13.6'}
          textAnchor="middle"
          fontSize={priority === 'p1' ? '9.5' : '10.5'}
          fontWeight="800"
          fill={textColor}
          fontFamily="var(--hmi-font-ui, var(--forge-font))"
        >
          {label}
        </text>
      </svg>
      {showCount && typeof count === 'number' && count > 0 && (
        <span className="forge-sidenav-alarm-count">{count}</span>
      )}
    </span>
  )
}
