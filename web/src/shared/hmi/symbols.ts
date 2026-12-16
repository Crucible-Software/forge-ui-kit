import { oneOf } from './oneOf'

export interface SymbolDrawing {
  name: string
  /** A static symbol has one neutral fill and no state. */
  kind: 'device' | 'static'
  fill: string
  outline: string
  /** Feet or letters. They stay upright when the rest turns or is mirrored. */
  fixed?: string
}

/** Original drawings on a 24 x 24 grid. Fills use the even-odd rule, and rotation is about (12, 12). */
const DRAWINGS = {
  pump: {
    name: 'Pump',
    kind: 'device',
    fill: 'M18.5 12A6.5 6.5 0 1 1 14.5 6V2.5H18.5Z M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z',
    outline: 'M18.5 12A6.5 6.5 0 1 1 14.5 6V2.5H18.5Z M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z M13 2.5H20',
    fixed: 'M8.5 17.5L6.5 21.5H17.5L15.5 17.5',
  },
  motor: {
    name: 'Motor',
    kind: 'device',
    fill: 'M4.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z',
    outline: 'M4.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z',
    fixed: 'M9 14.75V9.25L12 12.6L15 9.25V14.75',
  },
  valve: {
    name: 'Valve',
    kind: 'device',
    fill: 'M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z',
    outline: 'M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z M12 12V5.5 M8.5 5.5H15.5',
  },
  controlValve: {
    name: 'Control valve',
    kind: 'device',
    fill: 'M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z',
    outline: 'M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z M12 12V7.5 M8 7.5A4 4 0 0 1 16 7.5Z',
  },
  rotaryValve: {
    name: 'Rotary valve',
    kind: 'device',
    fill: 'M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z',
    outline: 'M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M12 6V18 M6 12H18 M8 3H16 M8 21H16 M9.5 3V6.5 M14.5 3V6.5 M9.5 21V17.5 M14.5 21V17.5',
  },
  agitator: {
    name: 'Agitator',
    kind: 'device',
    fill: 'M9 2.5H15V7.5H9Z M6.5 18Q12 15 17.5 18Q12 21 6.5 18Z',
    outline: 'M9 2.5H15V7.5H9Z M12 7.5V18 M6.5 18Q12 15 17.5 18Q12 21 6.5 18Z',
  },
  conveyor: {
    name: 'Conveyor',
    kind: 'device',
    fill: 'M5 9.5H19A3.5 3.5 0 0 1 19 16.5H5A3.5 3.5 0 0 1 5 9.5Z M3.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M17.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z',
    outline: 'M5 9.5H19A3.5 3.5 0 0 1 19 16.5H5A3.5 3.5 0 0 1 5 9.5Z M3.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M17.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z',
  },
  hammerMill: {
    name: 'Hammer mill',
    kind: 'device',
    fill: 'M4 6H20V20.5H4Z M6.4 13.2a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0 -11.2 0Z',
    outline: 'M4 6H20V20.5H4Z M7 1.8H17L14.5 6H9.5Z M12 13.2L14.76 15.96 M12 13.2L9.24 15.96 M12 13.2L9.24 10.44 M12 13.2L14.76 10.44 M15.61 15.11L13.91 16.81 M10.09 16.81L8.39 15.11 M8.39 11.29L10.09 9.59 M13.91 9.59L15.61 11.29 M12 20.5V22.5',
  },
  reliefValve: {
    name: 'Relief valve',
    kind: 'static',
    fill: 'M8 22H16L12 14Z M21 10V18L12 14Z',
    outline: 'M8 22H16L12 14Z M21 10V18L12 14Z M12 14V11.5 L9 10.5 L15 8.5 L9 6.5 L15 4.5 L12 3.5 V2',
  },
  agitatedVessel: {
    name: 'Agitated vessel',
    kind: 'static',
    fill: 'M6 4H18V15Q12 21 6 15Z',
    outline: 'M6 4H18V15Q12 21 6 15Z M4 6V15.5Q12 23.5 20 15.5V6 M12 1.5V14 M9.5 14H14.5',
  },
  column: {
    name: 'Column',
    kind: 'static',
    fill: 'M9 2H15V22H9Z',
    outline: 'M9 2H15V22H9Z M9 6H15 M9 10H15 M9 14H15 M9 18H15',
  },
  condenser: {
    name: 'Condenser',
    kind: 'static',
    fill: 'M5 8.5H19A3.5 3.5 0 0 1 19 15.5H5A3.5 3.5 0 0 1 5 8.5Z',
    outline: 'M5 8.5H19A3.5 3.5 0 0 1 19 15.5H5A3.5 3.5 0 0 1 5 8.5Z M6 11H18 M6 13H18 M8 8.5V5.5 M16 15.5V18.5',
  },
  scale: {
    name: 'Scale',
    kind: 'static',
    fill: 'M3.5 18.5H20.5V20.5H3.5Z',
    outline: 'M3.5 18.5H20.5V20.5H3.5Z M7 18.5V14H17V18.5 M12 14V6 M6 6H18 M6 6L4 11H8Z M18 6L16 11H20Z',
  },
  silo: {
    name: 'Silo',
    kind: 'static',
    fill: 'M6 2.5H18V14.5L12 21.5L6 14.5Z',
    outline: 'M6 2.5H18V14.5L12 21.5L6 14.5Z',
  },
  fan: {
    name: 'Fan',
    kind: 'device',
    fill: 'M4 13.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z M7 13.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z',
    outline: 'M4 13.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z M11 6.5H20.5V11.5H17.7 M11 13.5V10 M11 13.5L14 15.3 M11 13.5L8 15.3',
  },
  compressor: {
    name: 'Compressor',
    kind: 'device',
    fill: 'M4 4.5L20 8.5V15.5L4 19.5Z',
    outline: 'M4 4.5L20 8.5V15.5L4 19.5Z M1.5 12H4 M20 12H22.5',
  },
  heater: {
    name: 'Heater',
    kind: 'device',
    fill: 'M3 6H21V18H3Z M6 9H18V15H6Z',
    outline: 'M3 6H21V18H3Z M6.5 12L8.5 10L11 14L13.5 10L15.8 14L17.5 12',
  },
  ballValve: {
    name: 'Ball valve',
    kind: 'device',
    fill: 'M3 7.5L9.32 10.66A3 3 0 0 0 9.32 13.34L3 16.5Z M21 7.5L14.68 10.66A3 3 0 0 1 14.68 13.34L21 16.5Z',
    outline: 'M3 7.5L9.32 10.66A3 3 0 0 0 9.32 13.34L3 16.5Z M21 7.5L14.68 10.66A3 3 0 0 1 14.68 13.34L21 16.5Z M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z',
  },
  butterflyValve: {
    name: 'Butterfly valve',
    kind: 'device',
    fill: 'M5 17.5Q7.5 8.5 19 6.5Q16.5 15.5 5 17.5Z',
    outline: 'M5 17.5Q7.5 8.5 19 6.5Q16.5 15.5 5 17.5Z M4 5V19 M20 5V19',
  },
  threeWayValve: {
    name: 'Three-way valve',
    kind: 'device',
    fill: 'M3 6.5L12 11L3 15.5Z M21 6.5L12 11L21 15.5Z M7.5 20L12 11L16.5 20Z',
    outline: 'M3 6.5L12 11L3 15.5Z M21 6.5L12 11L21 15.5Z M7.5 20L12 11L16.5 20Z M12 11V4 M8.5 4H15.5',
  },
  bucketElevator: {
    name: 'Bucket elevator',
    kind: 'device',
    fill: 'M6.5 7A5.5 5.5 0 0 1 17.5 7V17A5.5 5.5 0 0 1 6.5 17Z M10 7.5H14V16.5H10Z',
    outline: 'M6.5 7A5.5 5.5 0 0 1 17.5 7V17A5.5 5.5 0 0 1 6.5 17Z M10 7.5H14V16.5H10Z M17.5 6L22 9 M2 14L6.5 17',
  },
  screwConveyor: {
    name: 'Screw conveyor',
    kind: 'device',
    fill: 'M3 16L6 8L9 16Z M9 16L12 8L15 16Z M15 16L18 8L21 16Z',
    outline: 'M3 8H21V16H3Z M3 16L6 8L9 16L12 8L15 16L18 8L21 16 M1 12H3 M21 12H23',
  },
  dragConveyor: {
    name: 'Drag conveyor',
    kind: 'device',
    fill: 'M2.5 7.5H7.25V16.5H2.5Z M12 7.5H16.75V16.5H12Z',
    outline: 'M2.5 7.5H21.5V16.5H2.5Z M7.25 7.5V16.5 M12 7.5V16.5 M16.75 7.5V16.5',
  },
  slideGate: {
    name: 'Slide gate',
    kind: 'device',
    fill: 'M4 9.5H18V14.5H4Z',
    outline: 'M4 9.5H18V14.5H4Z M7 2.5V9.5 M15 2.5V9.5 M7 14.5V21.5 M15 14.5V21.5 M18 12H22 M22 9.5V14.5',
  },
  diverter: {
    name: 'Diverter',
    kind: 'device',
    fill: 'M9 3H15V8L21 19H15.5L12 12.5L8.5 19H3L9 8Z',
    outline: 'M9 3H15V8L21 19H15.5L12 12.5L8.5 19H3L9 8Z',
  },
  distributor: {
    name: 'Distributor',
    kind: 'device',
    fill: 'M9 5H15L18 10.5H6Z',
    outline: 'M9 5H15L18 10.5H6Z M12 1.5V5 M7 10.5L3 21 M10.3 10.5L9 21 M13.7 10.5L15 21 M17 10.5L21 21',
  },
  dryer: {
    name: 'Dryer',
    kind: 'device',
    fill: 'M5 7L12 2L19 7V21.5H5Z M8 9H16V19H8Z',
    outline: 'M5 7L12 2L19 7V21.5H5Z M10.3 17.5Q8.6 15.7 10.3 14T10.3 10.5 M13.7 17.5Q12 15.7 13.7 14T13.7 10.5',
  },
  screener: {
    name: 'Screener',
    kind: 'device',
    fill: 'M3 9L21 12.5V14L14 20.5H10L3 14Z',
    outline: 'M3 4H21V14L14 20.5H10L3 14Z M3 9L21 12.5 M6 6.5H8 M11 7.5H13 M16 8.5H18',
  },
  rollerMill: {
    name: 'Roller mill',
    kind: 'device',
    fill: 'M4.6 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z M12.8 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z',
    outline: 'M4.6 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z M12.8 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z M3 8H21V18H3Z M6 2.5H18L14.5 8H9.5Z M12 18V21.5',
  },
  dustCollector: {
    name: 'Dust collector',
    kind: 'device',
    fill: 'M4.5 3H19.5V14L14 21.5H10L4.5 14Z M6.3 5.5H8.9V12.5H6.3Z M10.7 5.5H13.3V12.5H10.7Z M15.1 5.5H17.7V12.5H15.1Z',
    outline: 'M4.5 3H19.5V14L14 21.5H10L4.5 14Z M7.6 6V12 M12 6V12 M16.4 6V12',
  },
  checkValve: {
    name: 'Check valve',
    kind: 'static',
    fill: 'M4 6.5V17.5L20 6.5Z',
    outline: 'M4 6.5V17.5L20 6.5V17.5',
  },
  tank: {
    name: 'Tank',
    kind: 'static',
    fill: 'M5 7Q12 1.5 19 7V21H5Z',
    outline: 'M5 7Q12 1.5 19 7V21H5Z M5 7H19',
  },
  vessel: {
    name: 'Vessel',
    kind: 'static',
    fill: 'M7 7A5 5 0 0 1 17 7V17A5 5 0 0 1 7 17Z',
    outline: 'M7 7A5 5 0 0 1 17 7V17A5 5 0 0 1 7 17Z M7 7H17 M7 17H17',
  },
  heatExchanger: {
    name: 'Heat exchanger',
    kind: 'static',
    fill: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z',
    outline: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z M1.5 12H7L9.5 8L14.5 16L17 12H22.5',
  },
  filter: {
    name: 'Filter',
    kind: 'static',
    fill: 'M5 3.5H19V20.5H5Z',
    outline: 'M5 3.5H19V20.5H5Z M12 5.5V7.5 M12 11V13 M12 16.5V18.5',
  },
  cyclone: {
    name: 'Cyclone',
    kind: 'static',
    fill: 'M7 5H17V12L13.5 21H10.5L7 12Z',
    outline: 'M7 5H17V12L13.5 21H10.5L7 12Z M2.5 7H7 M12 1.5V9',
  },
  grainBin: {
    name: 'Grain bin',
    kind: 'static',
    fill: 'M3.5 9L12 3L20.5 9V21H3.5Z',
    outline: 'M3.5 9L12 3L20.5 9V21H3.5Z M3.5 9H20.5 M3.5 13H20.5 M3.5 17H20.5',
  },
  hopper: {
    name: 'Hopper',
    kind: 'static',
    fill: 'M3.5 5H20.5L14.5 17H9.5Z',
    outline: 'M3.5 5H20.5L14.5 17H9.5Z M9.5 17V21 M14.5 17V21',
  },
  receivingPit: {
    name: 'Receiving pit',
    kind: 'static',
    fill: 'M4 9H20L14.5 19H9.5Z',
    outline: 'M4 9H20L14.5 19H9.5Z M1.5 9H4 M20 9H22.5 M6.5 6V9 M10.2 6V9 M13.8 6V9 M17.5 6V9',
  },
  truckScale: {
    name: 'Truck scale',
    kind: 'static',
    fill: 'M2 8H22V11H2Z',
    outline: 'M2 8H22V11H2Z M6 11L4 16H8Z M18 11L16 16H20Z M2 16H22',
  },
  truck: {
    name: 'Truck',
    kind: 'static',
    fill: 'M1.5 6H14.5V15.5H1.5Z M14.5 9H19L22.5 12.5V15.5H14.5Z',
    outline: 'M1.5 6H14.5V15.5H1.5Z M14.5 9H19L22.5 12.5V15.5H14.5Z M3.5 17.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z M16 17.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z',
  },
  railcar: {
    name: 'Railcar',
    kind: 'static',
    fill: 'M2 5H22V12L18.5 16H13.5L12 14L10.5 16H5.5L2 12Z',
    outline: 'M2 5H22V12L18.5 16H13.5L12 14L10.5 16H5.5L2 12Z M4.7 18.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z M15.7 18.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z M1.5 20.5H22.5',
  },
} satisfies Record<string, SymbolDrawing>

export type SymbolKey = keyof typeof DRAWINGS
export const SYMBOLS: Readonly<Record<SymbolKey, SymbolDrawing>> = DRAWINGS
const SYMBOL_KEYS = Object.keys(DRAWINGS) as SymbolKey[]

export type DeviceState = 'running' | 'open' | 'stopped' | 'closed' | 'transitioning' | 'outOfService' | 'unknown'

export const STATE_LABEL: Readonly<Record<DeviceState, string>> = {
  running: 'Running',
  open: 'Open',
  stopped: 'Stopped',
  closed: 'Closed',
  transitioning: 'Transitioning',
  outOfService: 'Out of service',
  unknown: 'State unknown',
}
const STATE_KEYS = Object.keys(STATE_LABEL) as DeviceState[]

export type Rotation = 0 | 90 | 180 | 270

export const parseSymbol = (raw: unknown): SymbolKey | null => oneOf(raw, SYMBOL_KEYS)

/** Anything unreadable is `unknown`, never `stopped`. */
export const parseState = (raw: unknown): DeviceState => oneOf(raw, STATE_KEYS) ?? 'unknown'

/** Quarter turns only. Anything else is 0. */
export function parseRotation(raw: unknown): Rotation {
  const turn = ((Number(raw) % 360) + 360) % 360
  return turn === 90 || turn === 180 || turn === 270 ? turn : 0
}

export function symbolLabel(symbol: SymbolKey | null, state: DeviceState): string {
  if (!symbol) return `Unknown device, ${STATE_LABEL[state]}`
  const { name, kind } = SYMBOLS[symbol]
  return kind === 'static' ? name : `${name}, ${STATE_LABEL[state]}`
}
