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
import './instrument-bubble.css'
import { activateProps } from '@/shared/hmi/activate'
import { readText } from '@/shared/hmi/readText'
import { ForgeBridgeDelegate } from '@/shared/jsBridge'

export const INSTRUMENT_BUBBLE_COMPONENT_TYPE = 'forge.ui.instrument-bubble'

export interface InstrumentBubbleProps {
  letters: string
  number: string
  sharedDisplay: boolean
  interactive: boolean
  selected: boolean
}

const MAX_CHARS = 6

/** Shrinks longer text to stay inside the circle, and cuts what still does not fit. */
function BubbleText({ y, text }: { y: number; text: string }) {
  return (
    <text x="24" y={y} fontSize={text.length > 4 ? 9 : 13}>
      {text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS - 1)}…` : text}
    </text>
  )
}

export function InstrumentBubbleComponent({ props, emit, componentEvents }: ComponentProps<InstrumentBubbleProps>) {
  const { letters, number, sharedDisplay, interactive, selected } = props
  const name = [letters, number].filter(Boolean).join('-')

  return (
    <div
      {...emit({ classes: ['forge-root', 'forge-hmi', 'forge-hmi-bubble'] })}
      {...activateProps(interactive, () => componentEvents.fireComponentEvent('onClick', { letters, number }))}
      aria-label={[name, sharedDisplay && 'shared display'].filter(Boolean).join(', ')}
      data-selected={selected ? 'true' : undefined}
      data-testid="forge-instrument-bubble"
    >
      <svg viewBox="0 0 48 48" className="forge-hmi-bubble-mark" aria-hidden="true">
        {sharedDisplay && <rect data-part="shared" x="3" y="3" width="42" height="42" />}
        <circle cx="24" cy="24" r="21" />
        {sharedDisplay && <path data-part="shared" d="M3 24H45" />}
        <BubbleText y={20} text={letters} />
        <BubbleText y={37} text={number} />
      </svg>
    </div>
  )
}

export class InstrumentBubbleMeta implements ComponentMeta {
  getComponentType(): string {
    return INSTRUMENT_BUBBLE_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return InstrumentBubbleComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 48, height: 48 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): InstrumentBubbleProps {
    return {
      letters: readText(tree, 'letters'),
      number: readText(tree, 'number'),
      sharedDisplay: tree.readBoolean('sharedDisplay', false),
      interactive: tree.readBoolean('interactive', false),
      selected: tree.readBoolean('selected', false),
    }
  }
}
