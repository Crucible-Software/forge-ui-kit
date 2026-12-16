import { oneOf } from './hmi/oneOf'

export type AlarmPriority = 'p1' | 'p2' | 'p3' | 'p4' | 'diagnostic'
export type AlarmPriorityScale = 'named' | 'isa' | 'ignition'

/**
 * Normalizes an alarm priority value.
 *
 * Named strings (`p1`..`p4`, `critical`/`high`/`medium`/`low`, `diagnostic`/`diag`/`d`)
 * are always accepted unambiguously.
 *
 * Bare numeric values (`0`..`5`) are only accepted when `scale` is explicitly configured
 * (`"isa"`: 1=P1..4=P4, 5=D; `"ignition"`: 4=P1 Critical..1=P4 Low, 0=Diagnostic) so that
 * Ignition's numeric priority scale (where 1 is Low and 4 is Critical) is never silently inverted.
 */
export function normalizePriority(
  raw: string | number | undefined | null,
  scale: AlarmPriorityScale = 'named',
): AlarmPriority | null {
  if (raw === undefined || raw === null) return null
  const v = String(raw).trim().toLowerCase()
  if (!v) return null

  if (v === 'p1' || v === 'critical' || v === 'urgent') return 'p1'
  if (v === 'p2' || v === 'high') return 'p2'
  if (v === 'p3' || v === 'medium') return 'p3'
  if (v === 'p4' || v === 'low') return 'p4'
  if (v === 'diagnostic' || v === 'diag' || v === 'd') return 'diagnostic'

  if (scale === 'isa') {
    if (v === '1') return 'p1'
    if (v === '2') return 'p2'
    if (v === '3') return 'p3'
    if (v === '4') return 'p4'
    if (v === '5' || v === '0') return 'diagnostic'
  } else if (scale === 'ignition') {
    if (v === '4') return 'p1'
    if (v === '3') return 'p2'
    if (v === '2') return 'p3'
    if (v === '1') return 'p4'
    if (v === '0') return 'diagnostic'
  }

  return null
}

/** `unknown` is an alarm whose priority could not be read. It is always drawn, never hidden. */
export type AlarmMarkPriority = AlarmPriority | 'unknown'
export type AlarmMarkState = 'unackActive' | 'ackActive' | 'unackCleared' | 'shelved' | 'suppressed'

export interface AlarmInfo {
  priority: AlarmMarkPriority
  state: AlarmMarkState
}

const STATE_TEXT: Readonly<Record<AlarmMarkState, string>> = {
  unackActive: 'unacknowledged',
  ackActive: 'acknowledged',
  unackCleared: 'cleared, unacknowledged',
  shelved: 'shelved',
  suppressed: 'suppressed',
}

const STATES = Object.keys(STATE_TEXT) as AlarmMarkState[]

/** Reads an alarm priority. Null when empty; `unknown` for anything else it does not recognise, bare numbers included. */
export function parseAlarmPriority(raw: unknown): AlarmMarkPriority | null {
  const text = String(raw ?? '').trim()
  return text ? (normalizePriority(text) ?? 'unknown') : null
}

/** An unrecognised state reads as active and unacknowledged, so that a bad binding cannot hide an alarm. */
export function parseAlarm(priority: unknown, state: unknown): AlarmInfo | null {
  const parsed = parseAlarmPriority(priority)
  if (!parsed) return null
  return { priority: parsed, state: oneOf(state, STATES) ?? 'unackActive' }
}

/**
 * Reads an `{ priority, state }` object. Text or a number is taken as the priority itself. A list of
 * one is that alarm. Several alarms, or an object of another shape, read as an unknown priority.
 */
export function parseAlarmProp(alarm: unknown): AlarmInfo | null {
  if (Array.isArray(alarm)) {
    const alarms = alarm.map(parseAlarmProp).filter((entry) => entry !== null)
    return alarms.length > 1 ? parseAlarm('unknown', undefined) : (alarms[0] ?? null)
  }
  if (alarm !== null && typeof alarm === 'object') {
    const { priority, state, ...rest } = alarm as Record<string, unknown>
    return parseAlarm(priority ?? (Object.keys(rest).length > 0 ? 'unknown' : null), state)
  }
  return parseAlarm(alarm, undefined)
}

export function alarmLabel({ priority, state }: AlarmInfo): string {
  const name =
    priority === 'unknown'
      ? 'Alarm of unknown priority'
      : priority === 'diagnostic'
        ? 'Diagnostic alarm'
        : `Priority ${priority.slice(1)} alarm`
  return `${name}, ${STATE_TEXT[state]}`
}

/** ISA-101 contrast rule: light text on P1 and P4, dark on the rest. */
export const onAlarm = (priority: AlarmPriority): 'light' | 'dark' =>
  priority === 'p1' || priority === 'p4' ? 'light' : 'dark'
