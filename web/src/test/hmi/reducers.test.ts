import { expect, it } from 'vitest'
import { AlarmMarkMeta } from '@/components/alarm-mark/AlarmMarkComponent'
import { DeviceTileMeta } from '@/components/device-tile/DeviceTile'
import { InstrumentBubbleMeta } from '@/components/instrument-bubble/InstrumentBubble'
import { StatusChipMeta } from '@/components/status-chip/StatusChip'
import { StatusIndicatorMeta } from '@/components/status-indicator/StatusIndicator'
import { ValueReadoutMeta } from '@/components/value-readout/ValueReadout'

/** Like the real client: a default applies only when the prop is missing, and readString stringifies anything else. */
const treeOf = (value: unknown) => {
  const read = () => value
  return {
    read,
    readString: () => (typeof value === 'string' ? value : JSON.stringify(value)),
    readBoolean: (_: string, d: boolean) => (typeof value === 'boolean' ? value : d),
  } as never
}

const TEXT_PROPS: Array<[{ getPropsReducer(tree: never): object }, string[]]> = [
  [new DeviceTileMeta(), ['tag', 'unit']],
  [new StatusChipMeta(), ['label']],
  [new AlarmMarkMeta(), ['note']],
  [new ValueReadoutMeta(), ['label', 'unit']],
  [new StatusIndicatorMeta(), ['label']],
  [new InstrumentBubbleMeta(), ['letters', 'number']],
]

it.each(TEXT_PROPS)('%o shows a null text prop as empty and a number as its digits', (meta, names) => {
  for (const name of names) {
    expect(meta.getPropsReducer(treeOf(null))).toMatchObject({ [name]: '' })
    expect(meta.getPropsReducer(treeOf(101))).toMatchObject({ [name]: '101' })
  }
})
