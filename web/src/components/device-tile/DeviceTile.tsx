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
import './device-tile.css'
import { AlarmMark } from '@/shared/AlarmMark'
import { alarmLabel, parseAlarmProp } from '@/shared/alarmPriority'
import { activateProps } from '@/shared/hmi/activate'
import { Chip } from '@/shared/hmi/Chip'
import { CHIPS, layoutChips } from '@/shared/hmi/chips'
import { oneOf } from '@/shared/hmi/oneOf'
import { readText } from '@/shared/hmi/readText'
import { SymbolGraphic } from '@/shared/hmi/SymbolGraphic'
import { parseRotation, parseState, parseSymbol, symbolLabel } from '@/shared/hmi/symbols'
import { formatValue, parseQuality, qualityLabel } from '@/shared/hmi/values'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'
import { useHmiMode } from '@/shared/perspectiveTheme'

export const DEVICE_TILE_COMPONENT_TYPE = 'forge.ui.device-tile'

const READOUTS = ['below', 'above', 'left', 'right', 'none'] as const

export interface DeviceTileProps {
  symbol: unknown
  state: unknown
  rotation: unknown
  mirror: boolean
  variant: string
  chips: unknown
  alarm: unknown
  tag: string
  value: unknown
  unit: string
  quality: unknown
  readout: string
  interactive: boolean
  selected: boolean
}

/**
 * Device symbol, chips, alarm and readout in one drawing that scales to its box.
 * The tile is always centred in the box. Its place and size depend only on the box and
 * `readout`, never on live values, so lines drawn to it in a view stay connected.
 */
export function DeviceTileComponent({ props, emit, componentEvents }: ComponentProps<DeviceTileProps>) {
  const mode = useHmiMode()
  const symbol = parseSymbol(props.symbol)
  const state = parseState(props.state)
  const alarm = parseAlarmProp(props.alarm)
  const chips = layoutChips(props.chips)
  const quality = parseQuality(props.quality)
  const readout = oneOf(props.readout, READOUTS) ?? 'below'
  const value = formatValue(props.value)
  const reading = value && [value, props.unit].filter(Boolean).join(' ')

  const label = [
    props.tag,
    symbolLabel(symbol, state),
    ...chips.all.map((kind) => CHIPS[kind].name),
    alarm && alarmLabel(alarm),
    reading,
    qualityLabel(quality),
  ]
  const fireClick = () => componentEvents.fireComponentEvent('onClick', { symbol, tag: props.tag, state })

  return (
    <div
      {...emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-tile'] })}
      data-mode={mode}
      data-readout={readout}
      data-testid="forge-device-tile"
    >
      <div className="forge-hmi-tile-fit">
        <div
          {...activateProps(props.interactive, fireClick)}
          className="forge-hmi-stage"
          aria-label={label.filter(Boolean).join(', ')}
          data-part="stage"
          data-readout={readout}
          data-variant={props.variant === 'line' ? 'line' : 'tile'}
          data-selected={props.selected ? 'true' : undefined}
        >
          <div className="forge-hmi-tile-body" data-part="tile">
            <SymbolGraphic symbol={symbol} state={state} rotation={parseRotation(props.rotation)} mirror={props.mirror} />
          </div>
          {(alarm?.state === 'unackActive' || alarm?.state === 'ackActive') && (
            <div
              className={`forge-hmi-tile-frame ${alarm.state === 'unackActive' ? 'is-unack' : ''}`}
              data-part="alarm-frame"
              style={{ '--frame': `var(--forge-hmi-alarm-${alarm.priority})` } as React.CSSProperties}
            />
          )}
          {chips.shown.length > 0 && (
            <div className="forge-hmi-tile-chiprow" aria-hidden="true">
              <div className="forge-hmi-tile-chips" data-part="chips">
                {chips.shown.map((kind) => (
                  <Chip key={kind} kind={kind} format="short" priority={alarm?.priority} />
                ))}
                {chips.more > 0 && (
                  <span className="forge-hmi-chip" data-format="short">
                    +{chips.more}
                  </span>
                )}
              </div>
            </div>
          )}
          {alarm && (
            <div className="forge-hmi-tile-mark" aria-hidden="true">
              <AlarmMark priority={alarm.priority} state={alarm.state} />
            </div>
          )}
          {readout !== 'none' && (props.tag || reading) && (
            <div className="forge-hmi-tile-readout" data-part="readout" aria-hidden="true">
              <div className="forge-hmi-plate" data-quality={quality}>
                {props.tag && <div className="forge-hmi-tile-tag">{props.tag}</div>}
                {reading && (
                  <div className="forge-hmi-tile-value">
                    <span className="forge-hmi-num">{value}</span>
                    {props.unit && <span className="forge-hmi-unit"> {props.unit}</span>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export class DeviceTileMeta implements ComponentMeta {
  getComponentType(): string {
    return DEVICE_TILE_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return DeviceTileComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 160, height: 128 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): DeviceTileProps {
    return {
      symbol: tree.read('symbol', null),
      state: tree.read('state', null),
      rotation: tree.read('rotation', 0),
      mirror: tree.readBoolean('mirror', false),
      variant: tree.readString('variant', 'tile'),
      chips: tree.read('chips', []),
      alarm: tree.read('alarm', null),
      tag: readText(tree, 'tag'),
      value: tree.read('value', ''),
      unit: readText(tree, 'unit'),
      quality: tree.read('quality', undefined),
      readout: tree.readString('readout', 'below'),
      interactive: tree.readBoolean('interactive', false),
      selected: tree.readBoolean('selected', false),
    }
  }
}
