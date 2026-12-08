import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AbstractUIElementStore,
  ComponentMeta,
  ComponentProps,
  ComponentStoreDelegate,
  PComponent,
  PropertyTree,
} from '@inductiveautomation/perspective-client'
import '@/shared/theme.css'
import './segmented.css'
import { renderForgeIcon } from '@/shared/ForgeIcon'
import { ForgeBridgeDelegate, useForgeBridge } from '@/shared/jsBridge'

export const SEGMENTED_COMPONENT_TYPE = 'forge.ui.segmented'

export interface SegmentedOptionSpec {
  value: string
  label: string
  icon?: string
  count?: number | string
  disabled?: boolean
}

export interface SegmentedProps {
  options: SegmentedOptionSpec[]
  value: string
  size: 'sm' | 'md' | 'touch'
  fullWidth: boolean
  disabled: boolean
}

export function SegmentedComponent({
  props,
  emit,
  store,
  componentEvents,
}: ComponentProps<SegmentedProps>) {
  const options = useMemo<SegmentedOptionSpec[]>(
    () => (Array.isArray(props.options) ? props.options : []),
    [props.options],
  )
  const [selected, setSelected] = useState(props.value || options[0]?.value || '')
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (props.value !== undefined) setSelected(props.value)
  }, [props.value])

  const selectValue = (nextVal: string, opt?: SegmentedOptionSpec) => {
    if (props.disabled || opt?.disabled) return
    setSelected(nextVal)
    store?.props.write('value', nextVal)
    componentEvents.fireComponentEvent('onChange', {
      value: nextVal,
      label: opt?.label ?? nextVal,
    })
  }

  const stateRef = useRef({ selected })
  stateRef.current = { selected }

  useForgeBridge(store, () => ({
    setValue: (a: { value?: string } = {}) => {
      const val = String(a.value ?? '')
      const found = options.find((o) => o.value === val)
      selectValue(val, found)
      return val
    },
    getValue: () => stateRef.current.selected,
  }))

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    const container = listRef.current
    if (!container) return
    const btns = Array.from(container.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
    if (btns.length === 0) return
    e.preventDefault()
    const cur = btns.indexOf(document.activeElement as HTMLButtonElement)
    let nextIdx = 0
    if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = btns.length - 1
    else if (e.key === 'ArrowRight') nextIdx = cur < 0 ? 0 : (cur + 1) % btns.length
    else nextIdx = cur <= 0 ? btns.length - 1 : cur - 1
    btns[nextIdx].focus()
    btns[nextIdx].click()
  }

  const emitted = emit({
    classes: [
      'forge-root',
      'forge-segmented',
      `size-${props.size || 'md'}`,
      props.fullWidth ? 'is-full' : '',
    ],
  })

  return (
    <div
      {...emitted}
      ref={listRef}
      role="tablist"
      aria-label="Filter options"
      data-testid="forge-segmented"
      onKeyDown={handleKeyDown}
    >
      {options.map((opt) => {
        const isActive = selected === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={props.disabled || Boolean(opt.disabled)}
            className={`forge-seg-btn ${isActive ? 'is-active' : ''}`}
            data-testid={`forge-seg-${opt.value}`}
            onClick={() => selectValue(opt.value, opt)}
          >
            {opt.icon && (
              <span className="forge-seg-icon" aria-hidden="true">
                {renderForgeIcon(opt.icon, props.size === 'sm' ? 13 : 14, 1.8)}
              </span>
            )}
            <span>{opt.label}</span>
            {opt.count !== undefined && opt.count !== null && opt.count !== '' && (
              <span className="forge-seg-count">{String(opt.count)}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export class SegmentedMeta implements ComponentMeta {
  getComponentType(): string {
    return SEGMENTED_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return SegmentedComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 460, height: 38 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): SegmentedProps {
    return {
      options: (tree.readArray('options', []) as unknown as SegmentedOptionSpec[]) ?? [],
      value: tree.readString('value', ''),
      size: (tree.readString('size', 'md') as SegmentedProps['size']) ?? 'md',
      fullWidth: tree.readBoolean('fullWidth', false),
      disabled: tree.readBoolean('disabled', false),
    }
  }
}
