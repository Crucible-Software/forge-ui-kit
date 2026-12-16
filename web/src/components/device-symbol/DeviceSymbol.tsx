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
import { SymbolGraphic } from '@/shared/hmi/SymbolGraphic'
import { parseRotation, parseState, parseSymbol, symbolLabel } from '@/shared/hmi/symbols'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'

export const DEVICE_SYMBOL_COMPONENT_TYPE = 'forge.ui.device-symbol'

export interface DeviceSymbolProps {
  symbol: unknown
  state: unknown
  rotation: unknown
  mirror: boolean
}

export function DeviceSymbolComponent({ props, emit }: ComponentProps<DeviceSymbolProps>) {
  const symbol = parseSymbol(props.symbol)
  const state = parseState(props.state)

  return (
    <div
      {...emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-device-symbol'] })}
      role="img"
      aria-label={symbolLabel(symbol, state)}
      data-testid="forge-device-symbol"
    >
      <SymbolGraphic symbol={symbol} state={state} rotation={parseRotation(props.rotation)} mirror={props.mirror} />
    </div>
  )
}

export class DeviceSymbolMeta implements ComponentMeta {
  getComponentType(): string {
    return DEVICE_SYMBOL_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return DeviceSymbolComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 48, height: 48 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): DeviceSymbolProps {
    return {
      symbol: tree.read('symbol', null),
      state: tree.read('state', null),
      rotation: tree.read('rotation', 0),
      mirror: tree.readBoolean('mirror', false),
    }
  }
}
