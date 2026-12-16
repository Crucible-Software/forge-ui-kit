import { readFileSync } from 'fs'
import { resolve } from 'path'

/** Resolves the `--forge-hmi-*` roles in utilities.css the way a browser would, over the stock Ignition themes. */
export const css = readFileSync(resolve(__dirname, '../../shared/utilities.css'), 'utf8')

type Vars = Record<string, string>
export interface PaletteCase {
  theme: 'light' | 'dark'
  palette?: 'colour-safe' | 'high-contrast'
}

const neutrals = (hexes: string): Vars =>
  Object.fromEntries(hexes.split(' ').map((h, i) => [`--neutral-${(i + 1) * 10}`, h]))

const STOCK: Record<PaletteCase['theme'], Vars> = {
  light: {
    ...neutrals('#FAFAFA #F4F4F4 #D8D8D8 #BDBDBD #A1A1A1 #767676 #5E5E5E #515151 #323232'),
    '--error': '#DE1B1B', '--warning': '#AD5F00', '--info': '#3272D9', '--border': '#A1A1A1',
  },
  dark: {
    ...neutrals('#161616 #323232 #515151 #5E5E5E #767676 #A1A1A1 #BDBDBD #D8D8D8 #F4F4F4'),
    '--error': '#F55353', '--warning': '#FFB300', '--info': '#6BA5FF', '--border': '#767676',
  },
}

/** Custom properties of every rule whose selector list contains `selector` exactly. */
function declarations(selector: string): Vars {
  const out: Vars = {}
  for (const [, selectors, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(',').some((s) => s.trim() === selector)) continue
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[name] = value.trim()
  }
  return out
}

/** Splits on top-level commas. */
function args(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') depth--
    else if (text[i] === ',' && depth === 0) {
      out.push(text.slice(from, i).trim())
      from = i + 1
    }
  }
  return [...out, text.slice(from).trim()]
}

const rgb = (hex: string) => {
  const h = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}

function evaluate(value: string | undefined, vars: Vars): string | null {
  if (value === undefined || value === 'initial') return null
  if (/^#[0-9a-f]+$/i.test(value)) return value.toUpperCase()
  const fn = value.match(/^([\w-]+)\((.*)\)$/s)
  if (fn?.[1] === 'var') {
    const [name, ...fallback] = args(fn[2])
    return evaluate(vars[name], vars) ?? (fallback.length ? evaluate(fallback.join(', '), vars) : null)
  }
  if (fn?.[1] === 'color-mix') {
    const [, first, second] = args(fn[2])
    const [, colour, pct] = first.match(/^(.*)\s+([\d.]+)%$/s)!
    const [a, b, p] = [rgb(evaluate(colour, vars)!), rgb(evaluate(second, vars)!), Number(pct) / 100]
    return `#${a.map((x, i) => Math.round(x * p + b[i] * (1 - p)).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
  }
  throw new Error(`Cannot evaluate "${value}"`)
}

export function resolveToken(name: string, { theme, palette }: PaletteCase): string {
  const vars = {
    ...STOCK[theme],
    ...(palette ? declarations(`.fg-hmi-${palette}`) : {}),
    ...declarations('.forge-hmi'),
    ...(theme === 'dark' ? declarations('.forge-hmi[data-mode="dark"]') : {}),
  }
  const value = evaluate(`var(--forge-hmi-${name})`, vars)
  if (!value) throw new Error(`--forge-hmi-${name} does not resolve`)
  return value
}

export function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
