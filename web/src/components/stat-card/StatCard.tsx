import React, { useMemo } from 'react'
import {
  AbstractUIElementStore,
  ComponentMeta,
  ComponentProps,
  ComponentStoreDelegate,
  PComponent,
  PropertyTree,
} from '@inductiveautomation/perspective-client'
import '@/shared/theme.css'
import './stat-card.css'
import { renderForgeIcon } from '@/shared/ForgeIcon'
import { ForgeBridgeDelegate, useForgeBridge } from '@/shared/jsBridge'

export const STAT_CARD_COMPONENT_TYPE = 'forge.ui.stat-card'

export interface StatCardProps {
  label: string
  value: string | number
  unit: string
  caption: string
  delta: string
  deltaTone: 'positive' | 'negative' | 'neutral'
  tone: 'default' | 'info' | 'success' | 'warning' | 'danger'
  icon: string
  sparkline: number[]
  clickable: boolean
  loading: boolean
}

export function StatCardComponent({
  props,
  emit,
  store,
  componentEvents,
}: ComponentProps<StatCardProps>) {
  const sparkPoints = useMemo(() => {
    const arr = Array.isArray(props.sparkline)
      ? props.sparkline.map(Number).filter((n) => Number.isFinite(n))
      : []
    if (arr.length < 2) return ''
    const min = Math.min(...arr)
    const max = Math.max(...arr)
    const span = max - min || 1
    const w = 120
    const h = 28
    return arr
      .map((v, i) => {
        const x = (i / (arr.length - 1)) * w
        const y = h - 3 - ((v - min) / span) * (h - 6)
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }, [props.sparkline])

  useForgeBridge(store, () => ({
    setValue: (a: { value?: string | number; caption?: string; delta?: string } = {}) => {
      if (a.value !== undefined) store?.props.write('value', a.value)
      if (a.caption !== undefined) store?.props.write('caption', a.caption)
      if (a.delta !== undefined) store?.props.write('delta', a.delta)
      return true
    },
    getValue: () => props.value,
  }))

  const displayVal =
    typeof props.value === 'number' && Number.isFinite(props.value)
      ? props.value.toLocaleString()
      : String(props.value ?? '—')

  const emitted = emit({
    classes: ['forge-root', 'forge-stat', `tone-${props.tone || 'default'}`, props.clickable ? 'is-clickable' : ''],
  })

  const handleClick = () => {
    if (!props.clickable) return
    componentEvents.fireComponentEvent('onClick', {
      label: props.label,
      value: props.value,
    })
  }

  return (
    <div
      {...emitted}
      role={props.clickable ? 'button' : undefined}
      tabIndex={props.clickable ? 0 : undefined}
      data-testid="forge-stat-card"
      data-tone={props.tone || 'default'}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (props.clickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          handleClick()
        }
      }}
    >
      <div className="forge-stat-top">
        <span className="forge-stat-label">{props.label}</span>
        {props.icon && (
          <span className="forge-stat-icon" aria-hidden="true">
            {renderForgeIcon(props.icon, 16, 1.8)}
          </span>
        )}
      </div>

      <div className="forge-stat-value-row">
        {props.loading ? (
          <span className="forge-stat-skeleton" />
        ) : (
          <>
            <span className="forge-stat-value" data-testid="forge-stat-value">
              {displayVal}
            </span>
            {props.unit && <span className="forge-stat-unit">{props.unit}</span>}
          </>
        )}
        {props.delta && !props.loading && (
          <span className={`forge-stat-delta is-${props.deltaTone || 'neutral'}`}>{props.delta}</span>
        )}
      </div>

      <div className="forge-stat-bottom">
        {props.caption && <span className="forge-stat-caption">{props.caption}</span>}
        {sparkPoints && (
          <svg
            className="forge-stat-spark"
            viewBox="0 0 120 28"
            width="84"
            height="22"
            preserveAspectRatio="none"
            aria-hidden="true"
            data-testid="forge-stat-sparkline"
          >
            <polyline fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" points={sparkPoints} />
          </svg>
        )}
      </div>
    </div>
  )
}

export class StatCardMeta implements ComponentMeta {
  getComponentType(): string {
    return STAT_CARD_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return StatCardComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 240, height: 112 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): StatCardProps {
    return {
      label: tree.readString('label', 'Active SKUs'),
      value: (tree.read('value', 0) as string | number) ?? 0,
      unit: tree.readString('unit', ''),
      caption: tree.readString('caption', ''),
      delta: tree.readString('delta', ''),
      deltaTone: (tree.readString('deltaTone', 'neutral') as StatCardProps['deltaTone']) ?? 'neutral',
      tone: (tree.readString('tone', 'default') as StatCardProps['tone']) ?? 'default',
      icon: tree.readString('icon', 'package'),
      sparkline: (tree.readArray('sparkline', []) as unknown as number[]) ?? [],
      clickable: tree.readBoolean('clickable', false),
      loading: tree.readBoolean('loading', false),
    }
  }
}
