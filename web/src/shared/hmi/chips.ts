import { oneOf } from './oneOf'

/** An outline is normal automatic control. A filled chip has taken over or is blocking. */
export type ChipLook = 'outline' | 'filled' | 'band' | 'reservedFilled' | 'reservedOutline' | 'dashed' | 'alarm'

/** Short tags have at most three letters, so that three of them fit on a tile, and no two are one letter apart. */
const TABLE = {
  program: { short: 'PRG', long: 'PROGRAM', name: 'Program', look: 'outline' },
  operator: { short: 'OP', long: 'OPERATOR', name: 'Operator', look: 'filled' },
  maintenance: { short: 'MNT', long: 'MAINTENANCE', name: 'Maintenance', look: 'band' },
  override: { short: 'OVR', long: 'OVERRIDE', name: 'Override', look: 'filled' },
  hand: { short: 'HND', long: 'HAND', name: 'Hand', look: 'filled' },
  auto: { short: 'A', long: 'AUTO', name: 'Auto', look: 'outline' },
  manual: { short: 'M', long: 'MANUAL', name: 'Manual', look: 'filled' },
  cascade: { short: 'C', long: 'CASCADE', name: 'Cascade', look: 'outline' },
  interlocked: { short: 'ILK', long: 'INTERLOCKED', name: 'Interlocked', look: 'filled' },
  bypassed: { short: 'BYP', long: 'BYPASSED', name: 'Bypassed', look: 'reservedFilled' },
  forced: { short: 'FRC', long: 'FORCED', name: 'Forced', look: 'reservedOutline' },
  outOfService: { short: 'OOS', long: 'OUT OF SERVICE', name: 'Out of service', look: 'dashed' },
  faulted: { short: 'FLT', long: 'FAULTED', name: 'Faulted', look: 'alarm' },
} satisfies Record<string, { short: string; long: string; name: string; look: ChipLook }>

export type ChipKind = keyof typeof TABLE
export const CHIPS: Readonly<Record<ChipKind, { short: string; long: string; name: string; look: ChipLook }>> = TABLE
const KINDS = Object.keys(TABLE) as ChipKind[]

/** Highest first. Decides which chips show when there is no room for all of them. */
const IMPORTANCE: readonly ChipKind[] = [
  'bypassed', 'forced', 'faulted', 'interlocked', 'outOfService', 'maintenance', 'hand',
  'override', 'operator', 'manual', 'cascade', 'program', 'auto',
]
const ROOM = 3

export const parseChip = (raw: unknown): ChipKind | null => oneOf(raw, KINDS)

export interface ChipLayout {
  all: ChipKind[]
  shown: ChipKind[]
  more: number
}

/** Up to three chips show. With more, the two most important do, in the view's own order, and the rest are counted. */
export function layoutChips(raw: unknown): ChipLayout {
  const list: unknown[] = Array.isArray(raw) ? raw : [raw]
  const all = [...new Set(list.map(parseChip).filter((kind) => kind !== null))]
  if (all.length <= ROOM) return { all, shown: all, more: 0 }
  const top = IMPORTANCE.filter((kind) => all.includes(kind)).slice(0, ROOM - 1)
  return { all, shown: all.filter((kind) => top.includes(kind)), more: all.length - top.length }
}
