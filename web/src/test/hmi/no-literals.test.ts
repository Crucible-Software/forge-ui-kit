import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { expect, it } from 'vitest'

const src = resolve(__dirname, '../..')
const inFolder = (dir: string) => readdirSync(resolve(src, dir)).map((name) => `${dir}/${name}`)
const hmiSourceFiles = [
  ...['device-tile', 'device-symbol', 'status-chip', 'alarm-mark', 'value-readout', 'status-indicator', 'instrument-bubble']
    .flatMap((key) => inFolder(`components/${key}`)),
  ...inFolder('shared/hmi'),
  'shared/AlarmMark.tsx',
  'shared/alarm-mark.css',
]

it.each(hmiSourceFiles)('%s has no colour literal', (file) =>
  expect(readFileSync(resolve(src, file), 'utf8')).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/))
