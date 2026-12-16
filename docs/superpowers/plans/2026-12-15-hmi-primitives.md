# HMI Primitives Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add seven HMI components, card classes and two palettes to Forge UI Kit, and correct the alarm colours everywhere they appear.

**Architecture:** Colour roles are resolved once, in `utilities.css`, on the root of each HMI component so a palette class on any ancestor takes effect. Parsing, symbols, chips and the alarm mark are shared modules under `web/src/shared/`. The seven components are thin wrappers over them. The tile scales with CSS container units, so it needs no measuring code.

**Tech Stack:** Kotlin component descriptors, React 18.2 and TypeScript, Vite UMD bundles, Vitest with jsdom, JUnit with AssertJ, Playwright against an Ignition 8.3.3 container.

**Spec:** `docs/superpowers/specs/2026-12-15-hmi-primitives-design.md`. It holds the tables this plan refers to (chips, colours, palettes, symbol paths). Read both.

## Global Constraints

- "No company, site, PLC-library or process-specific names may appear in code, props, defaults, docs, showcase data or commit messages. Showcase tags are generic (`P-101`, `XV-201`)."
- "No colour literal appears in a component." Literals live in `web/src/shared/utilities.css` only.
- "Side Nav and Breadcrumb must look exactly as they do now, except for the corrected alarm colours above and the reduced-motion ring." The `forge-sidenav-alarm-*` class names stay.
- "No CSS reset, no changes to native `.ia_*` components, React and Perspective client external, no new runtime dependency."
- Text in every chip, readout and mark has at least 4.5:1 contrast in light, dark, high-contrast and colour-safe.
- "CSS-only blinking, and no per-component timers or polling."
- Every component takes `style` through `emit(...)` on its root, and uses `new ForgeBridgeDelegate(component)` with no added scripting methods.
- Read every live prop with `tree.read(path, default)`, not `readString`. `read` returns null for a null value and the default only when the prop is missing, and these components must tell the two apart.
- Commits carry no co-author line. Nothing is pushed, and no release is published, until the owner says so.

## Review Focus

1. Ignition quality text (`Good`, `Bad_NotFound`, `Bad_Stale`, `Uncertain_LastKnownValue`) or null reaches `quality`: it maps to the right look, and an unreadable quality never looks good. (Task 5)
2. The operator switches theme while the page is open: colours that differ by mode change at once. (Tasks 3, 9)
3. A tile sits in a flex container with `basis: auto`: it keeps a usable size and does not collapse to nothing. (Tasks 7, 9)
4. Loosely shaped bindings: `"RUNNING "`, `chips` as null or a single string, the same chip twice, `alarm` as a bare string. They draw what was meant, and an alarm is never lost. (Tasks 2, 4, 5, 7)
5. Enter is held down on an interactive tile: `onClick` fires once. (Task 6)

## Decisions this plan adds to the spec

- **P1** `fg-hmi-high-contrast` also sets its own background `#FFFFFF`, text `#000000`, `--hmi-graphic-vesselFill` `#CFCFCF` and the three quality colours `#1A1A1A`. Without these, black text sits on a dark view background under a dark theme.
- **P2** The kit's theme helper does not notice a live theme change, because Perspective swaps a `<link>` in the page head and the helper watches only `<html>`. Task 3 fixes the helper. Code Editor and ECharts use it too, so they also start to follow a live change.
- **P3** An unset `state` draws as `unknown`, so a tile fresh from the palette shows `?` until it is bound.
- **P4** Unset `quality` is `good`. Null or unrecognised `quality` is `uncertain`.
- **P5** Quality colours apply to the strike line, hatch and border. The text keeps the normal text colour, because the muted grey is 4.35:1 on the stock light theme.
- **P6** The tile's readout sits on a small paper plate, so it stays readable on any view background.

## File Structure

| File | Responsibility |
|---|---|
| `web/src/shared/utilities.css` (modify) | Colour roles `--forge-hmi-*`, two palettes, card classes |
| `web/src/shared/alarmPriority.ts` (create) | `AlarmPriority`, `normalizePriority` (moved), alarm parsing and wording |
| `web/src/shared/AlarmMark.tsx` (moved from `components/side-nav/`) | The one alarm mark drawing |
| `web/src/shared/perspectiveTheme.ts` (modify) | One shared theme-change subscription |
| `web/src/shared/hmi/symbols.ts`, `SymbolGraphic.tsx` | 14 symbols and their drawing |
| `web/src/shared/hmi/chips.ts`, `Chip.tsx` | Chip table, ranking, drawing |
| `web/src/shared/hmi/values.ts`, `activate.ts` | Quality and value formatting; click and key handling |
| `web/src/shared/hmi/hmi.css` | Structure of the shared pieces, no literals |
| `web/src/components/<key>/` and `web/src/entries/<key>.ts` | One thin component per key: `device-tile`, `device-symbol`, `status-chip`, `alarm-mark`, `value-readout`, `status-indicator`, `instrument-bubble` |
| `web/src/test/hmi/*.test.ts(x)` | Tests, one file per task |

All web commands run in `web/`. `npm test -- <path>` runs one file.

---

### Task 1: Colour roles, palettes and cards

**Files:**
- Modify: `web/src/shared/utilities.css` (append one section)
- Create: `web/src/test/hmi/palette.ts` (test helper), `web/src/test/hmi/palette.test.ts`

**Interfaces:**
- Produces CSS variables, declared on `.forge-hmi, .forge-sidenav-alarm-wrap` and on every card class (both `.psc-fg-*` and `.fg-*`): `--forge-hmi-text`, `-text2`, `-paper`, `-panel`, `-border`, `-running`, `-stopped`, `-transitioning`, `-out-of-service`, `-static`, `-alarm-p1` to `-alarm-p4`, `-alarm-diagnostic`, `-alarm-unknown` (= `-text`), `-alarm-inactive` (`#9A9A9A`), `-on-alarm-light`, `-on-alarm-dark`, `-bypass`, `-forced`, `-maintenance`, `-quality-bad`, `-quality-stale`, `-quality-uncertain`, `-hatch-line`.
- Produces test helper `resolveToken(name: string, o: { theme: 'light' | 'dark'; palette?: 'colour-safe' | 'high-contrast' }): string` (returns `#RRGGBB`) and `contrast(a: string, b: string): number`.

- [ ] **Step 1: Install and record the baseline**

Run: `npm ci --legacy-peer-deps && npm run typecheck && npm test`, then at the repo root `./gradlew test --console=plain`
Expected: all pass. If anything fails here, stop and report it before changing code.

- [ ] **Step 2: Write the helper and the failing tests**

The helper reads `utilities.css` from disk, collects declarations for the token block, the dark block and the chosen palette class, then evaluates `var()` with nested fallbacks, `initial` (treated as unset) and `color-mix(in srgb, A n%, B)`. Seed it with the stock theme values:

| | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 |
|---|---|---|---|---|---|---|---|---|---|
| light | `#FAFAFA` | `#F4F4F4` | `#D8D8D8` | `#BDBDBD` | `#A1A1A1` | `#767676` | `#5E5E5E` | `#515151` | `#323232` |
| dark | `#161616` | `#323232` | `#515151` | `#5E5E5E` | `#767676` | `#A1A1A1` | `#BDBDBD` | `#D8D8D8` | `#F4F4F4` |

```ts
const CASES = [
  { theme: 'light' }, { theme: 'dark' },
  { theme: 'light', palette: 'colour-safe' }, { theme: 'dark', palette: 'colour-safe' },
  { theme: 'light', palette: 'high-contrast' }, { theme: 'dark', palette: 'high-contrast' },
] as const
const PAIRS = [
  ['text', 'paper'], ['text2', 'paper'], ['paper', 'text'], ['text', 'panel'], ['text2', 'panel'],
  ['bypass', 'paper'], ['paper', 'bypass'], ['forced', 'paper'], ['maintenance', 'paper'],
  ['on-alarm-light', 'alarm-p1'], ['on-alarm-dark', 'alarm-p2'], ['on-alarm-dark', 'alarm-p3'],
  ['on-alarm-light', 'alarm-p4'], ['on-alarm-dark', 'alarm-diagnostic'], ['on-alarm-dark', 'alarm-inactive'],
  ['text', 'hatch-line'], ['text2', 'hatch-line'],
]
it.each(CASES)('every text pair is at least 4.5:1 in %o', (c) => {
  for (const [fg, bg] of PAIRS)
    expect(contrast(resolveToken(fg, c), resolveToken(bg, c)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5)
})
it('alarm colours are the same in light and dark and ignore --error, --warning and --info', () => {
  for (const theme of ['light', 'dark'] as const)
    expect(['p1', 'p2', 'p3', 'p4', 'diagnostic'].map((p) => resolveToken(`alarm-${p}`, { theme })))
      .toEqual(['#D50000', '#FF7A00', '#FFD600', '#B400B4', '#5DA9E9'])
})
it('bypass differs by mode, and forced and maintenance follow it', () => {
  expect(resolveToken('bypass', { theme: 'light' })).toBe('#B400B4')
  expect(resolveToken('bypass', { theme: 'dark' })).toBe('#F590F5')
  expect(resolveToken('forced', { theme: 'dark' })).toBe('#F590F5')
  expect(resolveToken('bypass', { theme: 'light', palette: 'colour-safe' })).toBe('#0072B2')
  expect(resolveToken('bypass', { theme: 'dark', palette: 'colour-safe' })).toBe('#56B4E9')
  expect(resolveToken('bypass', { theme: 'dark', palette: 'high-contrast' })).toBe('#B400B4')
})
it('high contrast is a light palette even under a dark theme', () => {
  const o = { theme: 'dark', palette: 'high-contrast' } as const
  expect(['text', 'text2', 'paper', 'panel', 'border', 'running', 'stopped', 'transitioning', 'out-of-service', 'static'].map((n) => resolveToken(n, o)))
    .toEqual(['#000000', '#1A1A1A', '#FFFFFF', '#FFFFFF', '#5A5A5A', '#1A1A1A', '#FFFFFF', '#8C8C8C', '#C8C8C8', '#CFCFCF'])
  for (const v of ['--hmi-chrome-bg: #FFFFFF', '--hmi-chrome-fg: #000000', '--hmi-surface-inset: #EAEAEA', '--hmi-border-panel: #5A5A5A'])
    expect(css).toContain(v)
})
it('every hmi utility class has both the .psc- and the plain selector', () => {
  for (const c of ['card', 'card-raised', 'card-alarm-p1', 'card-alarm-p2', 'card-alarm-p3', 'card-alarm-p4', 'colour-safe', 'high-contrast'])
    expect(css).toMatch(new RegExp(`\\.psc-fg-hmi-${c}\\b[^{]*\\.fg-hmi-${c}\\b`))
})
```

- [ ] **Step 3: Run `npm test -- src/test/hmi/palette.test.ts`.** Expected: FAIL, tokens not found.

- [ ] **Step 4: Add the section to `utilities.css`**

Each role is `var(<public variable>, <fallback>)` from the spec's Colours table. Where the fallback is a `--forge-*` variable, follow it with the matching `--neutral-*` and literal, because `utilities.css` can load without `theme.css`. Never declare these roles on `:root`: they would resolve there and ignore palettes set lower down. The parts the table does not determine:

```css
--forge-hmi-bypass: var(--hmi-badge-bypass, var(--forge-hmi-bypass-light, #B400B4));
--forge-hmi-hatch-line: color-mix(in srgb, var(--forge-hmi-quality-stale) 20%, var(--forge-hmi-paper));
/* dark: the component root carries data-mode */
.forge-hmi[data-mode="dark"] { --forge-hmi-bypass: var(--hmi-badge-bypass, var(--forge-hmi-bypass-dark, #F590F5)); }
/* colour-safe: "initial" clears a project's own bypass colour so the per-mode pair applies */
--hmi-badge-bypass: initial; --forge-hmi-bypass-light: #0072B2; --forge-hmi-bypass-dark: #56B4E9;
```

Cards: `fg-hmi-card` is panel paper, thin border, 8 px radius, `box-sizing: border-box`, normal text colour. `fg-hmi-card-raised` is the same on tile paper with the shadow `fg-card` uses. `fg-hmi-card-alarm-pN` is used with either and sets a 3 px border in that priority colour. Cards never blink. High contrast takes the spec's table, the Side Nav variables named under it, and P1.

- [ ] **Step 5: Run the file again, then `npm test`.** Expected: PASS.

- [ ] **Step 6: Commit** `feat: add HMI colour roles, palettes and card classes`

---

### Task 2: Shared alarm mark and the Alarm Mark component

**Files:**
- Create: `web/src/shared/alarmPriority.ts`, `web/src/components/alarm-mark/AlarmMarkComponent.tsx`, `web/src/test/hmi/alarm.test.tsx`
- Move: `web/src/components/side-nav/AlarmMark.tsx` → `web/src/shared/AlarmMark.tsx` (`git mv`)
- Modify: `web/src/shared/alarm-mark.css`, `web/src/components/side-nav/alarmUtils.ts`, `SideNav.tsx:55-88`, `web/src/components/breadcrumb/Breadcrumb.tsx:14-15`, `web/src/test/components.test.tsx:50-55` (import path only)

**Interfaces:**
- Consumes: `--forge-hmi-alarm-*`, `--forge-hmi-on-alarm-*`, `--forge-hmi-paper`, `--forge-hmi-text` (Task 1).
- Produces, from `@/shared/alarmPriority`:
  - `AlarmPriority`, `AlarmPriorityScale`, `normalizePriority(raw, scale?)`, moved unchanged out of `alarmUtils.ts`, which imports them and does not re-export them
  - `type AlarmMarkPriority = AlarmPriority | 'unknown'`
  - `type AlarmMarkState = 'unackActive' | 'ackActive' | 'unackCleared' | 'shelved' | 'suppressed'`
  - `interface AlarmInfo { priority: AlarmMarkPriority; state: AlarmMarkState }`
  - `parseAlarm(priority: unknown, state: unknown): AlarmInfo | null`
  - `parseAlarmProp(alarm: unknown): AlarmInfo | null` (an object is read as `{priority, state}`; anything else is taken as the priority)
  - `alarmLabel(a: AlarmInfo): string`
- Produces, from `@/shared/AlarmMark`: `AlarmMark` with its existing props plus `state?: AlarmMarkState`, which defaults to `unack ? 'unackActive' : 'ackActive'`; `priority` widens to `AlarmMarkPriority`.
- Produces `AlarmMarkComponent`, `AlarmMarkMeta`, `AlarmMarkProps { priority: unknown; state: unknown; note: string }`, type `forge.ui.alarm-mark`, test id `forge-alarm-mark`, default size 120 × 28.

- [ ] **Step 1: Write the failing tests**

```tsx
it.each([
  ['p1', 'ackActive', { priority: 'p1', state: 'ackActive' }],
  [' Critical ', 'UNACKCLEARED', { priority: 'p1', state: 'unackCleared' }],
  ['high', null, { priority: 'p2', state: 'unackActive' }],
  ['high', 'nonsense', { priority: 'p2', state: 'unackActive' }],
  [4, 'ackActive', { priority: 'unknown', state: 'ackActive' }],
  [0, undefined, { priority: 'unknown', state: 'unackActive' }],
  ['severe', 'ackActive', { priority: 'unknown', state: 'ackActive' }],
  ['', 'ackActive', null], ['  ', 'ackActive', null], [null, 'unackActive', null], [undefined, 'unackActive', null],
])('parseAlarm(%o, %o)', (p, s, out) => expect(parseAlarm(p, s)).toEqual(out))

it('a bare string or number in the alarm prop is never lost', () => {
  expect(parseAlarmProp('high')).toEqual({ priority: 'p2', state: 'unackActive' })
  expect(parseAlarmProp(3)).toEqual({ priority: 'unknown', state: 'unackActive' })
  expect(parseAlarmProp(null)).toBeNull()
  expect(parseAlarmProp({})).toBeNull()
})

it.each([
  [{ priority: 'p1', state: 'unackActive' }, 'Priority 1 alarm, unacknowledged'],
  [{ priority: 'p2', state: 'ackActive' }, 'Priority 2 alarm, acknowledged'],
  [{ priority: 'p3', state: 'unackCleared' }, 'Priority 3 alarm, cleared, unacknowledged'],
  [{ priority: 'p4', state: 'shelved' }, 'Priority 4 alarm, shelved'],
  [{ priority: 'diagnostic', state: 'suppressed' }, 'Diagnostic alarm, suppressed'],
  [{ priority: 'unknown', state: 'ackActive' }, 'Alarm of unknown priority, acknowledged'],
] as const)('alarmLabel(%o)', (a, text) => expect(alarmLabel(a)).toBe(text))

it('keeps the Side Nav wording and classes for existing callers', () => {
  const { container } = render(<AlarmMark priority="p1" count={3} unack />)
  const wrap = container.querySelector('.forge-sidenav-alarm-wrap')!
  expect(wrap).toHaveClass('is-unack')
  expect(wrap).toHaveAttribute('aria-label', 'Priority 1, 3 active, unacknowledged')
  expect(wrap.querySelector('polygon')).toHaveAttribute('fill', 'var(--forge-hmi-alarm-p1)')
})
it.each([['unackActive', true], ['ackActive', false], ['unackCleared', true], ['shelved', false], ['suppressed', false]] as const)(
  'only unacknowledged blinks: %s', (state, blinks) => {
    const { container } = render(<AlarmMark priority="p2" state={state} />)
    expect(container.firstElementChild!.classList.contains('is-unack')).toBe(blinks)
  })
it('draws cleared as an outline, shelved in grey, and unknown as ?', () => {
  const fill = (el: HTMLElement) => el.querySelector('svg')!.firstElementChild!.getAttribute('fill')
  expect(fill(render(<AlarmMark priority="p2" state="unackCleared" />).container)).toBe('var(--forge-hmi-paper)')
  expect(fill(render(<AlarmMark priority="p1" state="shelved" />).container)).toBe('var(--forge-hmi-alarm-inactive)')
  expect(render(<AlarmMark priority="unknown" state="ackActive" />).container).toHaveTextContent('?')
})
it('the component shows nothing without an alarm, and its note beside the mark with one', () => {
  const mount = (p: AlarmMarkProps) =>
    render(<AlarmMarkComponent {...createMockPerspectiveProps(p).componentProps} />).getByTestId('forge-alarm-mark')
  expect(mount({ priority: null, state: 'unackActive', note: 'x' })).toBeEmptyDOMElement()
  cleanup()
  const el = mount({ priority: 'p4', state: 'shelved', note: '12 min left' })
  expect(el).toHaveTextContent('12 min left')
  expect(el).toHaveAttribute('aria-label', 'Priority 4 alarm, shelved, 12 min left')
})
it('reduced motion stops the blink and adds a ring', () => {
  const reduced = alarmCss.slice(alarmCss.indexOf('prefers-reduced-motion'))
  expect(reduced).toMatch(/animation:\s*none/)
  expect(reduced).toMatch(/outline:/)
})
```

- [ ] **Step 2: Run `npm test -- src/test/hmi/alarm.test.tsx`.** Expected: FAIL, module not found.

- [ ] **Step 3: Move the parser and the mark, and update the importers.** Keep fills as SVG presentation attributes, so a project rule that targets `.forge-sidenav-alarm-svg` still wins. Replace every `var(--hmi-alarm-…)` and on-alarm literal in the file with the role variables.

- [ ] **Step 4: Add the new states.** `unackCleared`: paper fill, 2-unit stroke in the priority colour, text in `--forge-hmi-text`. `shelved` and `suppressed`: inactive grey, dark text. `unknown`: square, paper fill, stroke and `?` in `--forge-hmi-text`. Reduced-motion ring: `outline: 1.5px solid var(--forge-hmi-text); outline-offset: 1px` on the SVG, which does not change layout.

- [ ] **Step 5: Implement `AlarmMarkComponent` and `AlarmMarkMeta`.** The root has classes `forge-root forge-hmi forge-hmi-alarm`. With an alarm it has `role="img"` and the label, and its children are `aria-hidden`.

- [ ] **Step 6: Run `npm run typecheck && npm test`.** Expected: PASS, with `components.test.tsx` changed only in its import path.

- [ ] **Step 7: Commit** `feat: share the alarm mark, correct its colours and add Alarm Mark`. The body says Side Nav and Breadcrumb alarm colours change.

---

### Task 3: Theme helper follows a live theme change

**Files:**
- Modify: `web/src/shared/perspectiveTheme.ts`
- Test: `web/src/test/hmi/theme.test.tsx`

**Interfaces:**
- Produces: `subscribeThemeChange(cb: () => void): () => void`, one `MutationObserver` on `<html>` plus one capturing `load` listener on `document.head` for the whole page, both removed when the last subscriber leaves. `usePerspectiveThemeMode(requested, ref?)` keeps its signature and uses it.
- Produces: `useHmiMode(): 'light' | 'dark'`, which is `usePerspectiveThemeMode('auto')` with no ref. A ref to a transparent element reads as light even under a dark theme, so HMI components must not pass one.

- [ ] **Step 1: Write the failing tests**

```tsx
const Probe = () => <i data-testid="m">{useHmiMode()}</i>
afterEach(() => { document.body.style.backgroundColor = ''; document.head.querySelectorAll('link').forEach((l) => l.remove()) })

it('changes mode when Perspective swaps the theme link', () => {
  document.body.style.backgroundColor = 'rgb(250, 250, 250)'
  render(<Probe />)
  expect(screen.getByTestId('m')).toHaveTextContent('light')
  const link = document.head.appendChild(document.createElement('link'))
  document.body.style.backgroundColor = 'rgb(22, 22, 22)'
  act(() => { link.dispatchEvent(new Event('load')) })
  expect(screen.getByTestId('m')).toHaveTextContent('dark')
})
it('uses one observer for 300 components and cleans up', () => {
  const disconnect = vi.fn()
  const Observer = vi.fn(function () { return { observe: vi.fn(), disconnect } })
  vi.stubGlobal('MutationObserver', Observer)
  const { unmount } = render(<>{Array.from({ length: 300 }, (_, i) => <Probe key={i} />)}</>)
  expect(Observer).toHaveBeenCalledTimes(1)
  unmount()
  expect(disconnect).toHaveBeenCalledTimes(1)
  vi.unstubAllGlobals()
})
```

- [ ] **Step 2: Run the file.** Expected: FAIL, `useHmiMode` is not exported.
- [ ] **Step 3: Implement.** Subscribers that resolve to the same mode must not re-render.
- [ ] **Step 4: Run `npm run typecheck && npm test`.** Expected: PASS, Code Editor and ECharts tests included.
- [ ] **Step 5: Commit** `fix: follow a Perspective theme change while the page is open`

---

### Task 4: Symbols and Device Symbol

**Files:**
- Create: `web/src/shared/hmi/symbols.ts`, `SymbolGraphic.tsx`, `hmi.css`, `web/src/components/device-symbol/DeviceSymbol.tsx`, `web/src/test/hmi/symbol.test.tsx`

**Interfaces:**
- Produces, from `@/shared/hmi/symbols`:
  - `SYMBOLS: Readonly<Record<SymbolKey, { name: string; kind: 'device' | 'static'; fill: string; outline: string }>>`, paths copied exactly from the spec's appendix. Names: Pump, Motor, Valve, Control valve, Rotary valve, Agitator, Conveyor, Hammer mill, Relief valve, Agitated vessel, Column, Condenser, Scale, Silo.
  - `type DeviceState = 'running' | 'open' | 'stopped' | 'closed' | 'transitioning' | 'outOfService' | 'unknown'`
  - `parseSymbol(raw: unknown): SymbolKey | null`, `parseState(raw: unknown): DeviceState`, `parseRotation(raw: unknown): 0 | 90 | 180 | 270`
  - `STATE_LABEL: Record<DeviceState, string>`: Running, Open, Stopped, Closed, Transitioning, Out of service, State unknown
  - `symbolLabel(symbol: SymbolKey | null, state: DeviceState): string`
- Produces, from `@/shared/hmi/SymbolGraphic`: `SymbolGraphic({ symbol: SymbolKey | null; state: DeviceState; rotation: 0 | 90 | 180 | 270 })`, an `<svg viewBox="0 0 24 24" data-part="symbol">`.
- Produces `DeviceSymbolComponent`, `DeviceSymbolMeta`, `DeviceSymbolProps { symbol: unknown; state: unknown; rotation: unknown }`, type `forge.ui.device-symbol`, test id `forge-device-symbol`, default size 48 × 48.

- [ ] **Step 1: Write the failing tests**

```tsx
it('has the 14 symbols, 8 of them devices', () => {
  expect(Object.keys(SYMBOLS)).toHaveLength(14)
  expect(Object.values(SYMBOLS).filter((s) => s.kind === 'device')).toHaveLength(8)
})
it.each([['RUNNING ', 'running'], ['outofservice', 'outOfService'], ['Closed', 'closed'],
  [null, 'unknown'], [undefined, 'unknown'], ['', 'unknown'], [true, 'unknown'], [1, 'unknown'], [{}, 'unknown'], ['tripped', 'unknown']])(
  'parseState(%o) is %s', (raw, out) => expect(parseState(raw)).toBe(out))
it.each([['controlvalve', 'controlValve'], ['constructor', null], ['boiler', null], [null, null]])(
  'parseSymbol(%o) is %s', (raw, out) => expect(parseSymbol(raw)).toBe(out))
it.each([[90, 90], ['270', 270], [-90, 270], [360, 0], [45, 0], [null, 0], ['x', 0]])(
  'parseRotation(%o) is %d', (raw, out) => expect(parseRotation(raw)).toBe(out))

const FILL = { running: 'running', open: 'running', stopped: 'stopped', closed: 'stopped', transitioning: 'transitioning' } as const
it.each(Object.entries(FILL))('state %s fills with %s', (state, role) => {
  const { container } = render(<SymbolGraphic symbol="pump" state={state as DeviceState} rotation={0} />)
  expect(container.querySelector('[data-part="fill"]')).toHaveAttribute('fill', `var(--forge-hmi-${role})`)
})
it('out of service is hatched with a dashed outline', () => {
  const { container } = render(<SymbolGraphic symbol="valve" state="outOfService" rotation={0} />)
  expect(container.querySelector('[data-part="fill"]')!.getAttribute('fill')).toMatch(/^url\(#/)
  expect(container.querySelector('[data-part="outline"]')).toHaveAttribute('stroke-dasharray', '3 2')
})
it('unknown has no fill, a dotted outline and an upright ?', () => {
  const { container } = render(<SymbolGraphic symbol="valve" state="unknown" rotation={180} />)
  expect(container.querySelector('[data-part="fill"]')).toHaveAttribute('fill', 'none')
  expect(container.querySelector('text')).toHaveTextContent('?')
  expect(container.querySelector('text')!.closest('[transform]')).toBeNull()
})
it('two hatched symbols do not share a pattern id', () => {
  const g = <SymbolGraphic symbol="pump" state="outOfService" rotation={0} />
  const ids = [...render(<>{g}{g}</>).container.querySelectorAll('pattern')].map((p) => p.id)
  expect(new Set(ids).size).toBe(2)
})
it.each(Object.keys(SYMBOLS) as SymbolKey[])('%s rotates about its centre in every state without throwing', (symbol) => {
  for (const state of Object.keys(STATE_LABEL) as DeviceState[]) {
    const { container, unmount } = render(<SymbolGraphic symbol={symbol} state={state} rotation={90} />)
    expect(container.querySelector('g')).toHaveAttribute('transform', 'rotate(90 12 12)')
    if (SYMBOLS[symbol].kind === 'static') {
      expect(container.querySelector('[data-part="fill"]')).toHaveAttribute('fill', 'var(--forge-hmi-static)')
      expect(container.querySelector('text')).toBeNull()
    }
    unmount()
  }
})
it('an unrecognised symbol is an outlined square with ?', () => {
  const { componentProps } = createMockPerspectiveProps<DeviceSymbolProps>({ symbol: 'boiler', state: 'running', rotation: 0 })
  render(<DeviceSymbolComponent {...componentProps} />)
  const el = screen.getByTestId('forge-device-symbol')
  expect(el).toHaveTextContent('?')
  expect(el).toHaveAttribute('aria-label', 'Unknown device, Running')
})
it('a static symbol does not announce a state', () => expect(symbolLabel('column', 'running')).toBe('Column'))
```

- [ ] **Step 2: Run `npm test -- src/test/hmi/symbol.test.tsx`.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement the module and the graphic.** Fill rule even-odd. Outline `stroke-width="1.5"` with `vector-effect="non-scaling-stroke"`, round joins and caps. Dotted outline `stroke-dasharray="0.1 3"`. Pattern ids come from `useId()` with the colons removed. The unknown-symbol square is `M4 4H20V20H4Z` with a centred `?` and paper fill.
- [ ] **Step 4: Implement `DeviceSymbolComponent` and `DeviceSymbolMeta`.** The root has `role="img"`. The SVG fills it, centred, with its proportions kept.
- [ ] **Step 5: Run the file, then `npm run typecheck && npm test`.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: add HMI symbols and Device Symbol`

---

### Task 5: Status Chip, Status Indicator and Value Readout

**Files:**
- Create: `web/src/shared/hmi/chips.ts`, `Chip.tsx`, `values.ts`, `web/src/components/status-chip/StatusChip.tsx`, `web/src/components/status-indicator/StatusIndicator.tsx`, `web/src/components/value-readout/ValueReadout.tsx`, `web/src/test/hmi/chips.test.tsx`, `web/src/test/hmi/values.test.tsx`
- Modify: `web/src/shared/hmi/hmi.css`

**Interfaces:**
- Consumes: `useHmiMode` (Task 3), `parseAlarm`, `normalizePriority`, `AlarmMarkPriority` (Task 2), `parseState`, `STATE_LABEL` (Task 4).
- Produces, from `@/shared/hmi/chips`:
  - `type ChipKind` (the 13 kinds), `CHIPS: Readonly<Record<ChipKind, { short: string; long: string; name: string; look: 'outline' | 'filled' | 'band' | 'reservedFilled' | 'reservedOutline' | 'dashed' | 'alarm' }>>` from the spec's chip table. `name` is the long text in sentence case.
  - `parseChip(raw: unknown): ChipKind | null`
  - `layoutChips(raw: unknown): { all: ChipKind[]; shown: ChipKind[]; more: number }`
- Produces `Chip({ kind: ChipKind; format: 'short' | 'long'; label?: string; priority?: AlarmMarkPriority | null })`, sized in `em`.
- Produces, from `@/shared/hmi/values`: `type Quality = 'good' | 'bad' | 'stale' | 'uncertain'`, `parseQuality(raw: unknown): Quality`, `formatValue(raw: unknown): string`, `qualityLabel(q: Quality): string` (`''`, `bad quality`, `stale`, `uncertain`).
- Produces components (test ids `forge-status-chip`, `forge-status-indicator`, `forge-value-readout`) and their Metas:
  - `StatusChipProps { kind: unknown; format: string; label: string; priority: unknown }`, 110 × 24
  - `StatusIndicatorProps { state: unknown; label: string }`, 120 × 24
  - `ValueReadoutProps { label: string; value: unknown; unit: string; quality: unknown; limitPriority: unknown }`, 120 × 52

- [ ] **Step 1: Write the failing tests**

```tsx
// chips.test.tsx
it('has the 13 kinds with the agreed text', () => {
  expect(Object.fromEntries(Object.entries(CHIPS).map(([k, c]) => [k, [c.short, c.long]]))).toEqual({
    program: ['PROG', 'PROGRAM'], operator: ['OPER', 'OPERATOR'], maintenance: ['MAINT', 'MAINTENANCE'],
    override: ['OVRD', 'OVERRIDE'], hand: ['HAND', 'HAND'], auto: ['A', 'AUTO'], manual: ['M', 'MANUAL'],
    cascade: ['C', 'CASCADE'], interlocked: ['ILK', 'INTERLOCKED'], bypassed: ['BYP', 'BYPASSED'],
    forced: ['FRC', 'FORCED'], outOfService: ['OOS', 'OUT OF SERVICE'], faulted: ['FLT', 'FAULTED'],
  })
})
it.each([
  [['operator', 'interlocked'], ['operator', 'interlocked'], 0],
  [['auto', 'operator', 'interlocked'], ['auto', 'operator', 'interlocked'], 0],
  [['auto', 'operator', 'interlocked', 'bypassed'], ['interlocked', 'bypassed'], 2],
  [['program', 'forced', 'cascade', 'bypassed', 'auto'], ['forced', 'bypassed'], 3],
  [['operator', 'Operator ', 'nope', null, 'auto'], ['operator', 'auto'], 0],
  ['manual', ['manual'], 0], [null, [], 0], [undefined, [], 0], [{}, [], 0],
])('layoutChips(%o)', (raw, shown, more) => expect(layoutChips(raw)).toMatchObject({ shown, more }))
it('ranks every kind in the agreed order', () => {
  const rank = ['bypassed', 'forced', 'faulted', 'interlocked', 'outOfService', 'maintenance', 'hand', 'override', 'operator', 'manual', 'cascade', 'program', 'auto']
  for (let i = 0; i + 4 <= rank.length; i++)
    expect(layoutChips(rank.slice(i, i + 4).reverse()).shown).toEqual([rank[i + 1], rank[i]])
})
const chip = (p: Partial<StatusChipProps>) => {
  const { componentProps } = createMockPerspectiveProps<StatusChipProps>({ kind: 'auto', format: 'short', label: '', priority: '', ...p })
  return render(<StatusChipComponent {...componentProps} />).getByTestId('forge-status-chip')
}
it('shows short, long and replaced text', () => {
  expect(chip({ kind: 'operator' })).toHaveTextContent(/^OPER$/); cleanup()
  expect(chip({ kind: 'operator', format: 'long' })).toHaveTextContent(/^OPERATOR$/); cleanup()
  expect(chip({ kind: 'operator', label: 'BEDIENER' })).toHaveTextContent(/^BEDIENER$/)
})
it('an unrecognised kind draws nothing', () => expect(chip({ kind: 'nope' })).toBeEmptyDOMElement())
it('only a faulted chip takes the alarm colour', () => {
  const border = (el: HTMLElement) => (el.querySelector('.forge-hmi-chip') as HTMLElement).style.getPropertyValue('--chip-alarm')
  expect(border(chip({ kind: 'faulted', priority: 'high' }))).toBe('var(--forge-hmi-alarm-p2)'); cleanup()
  expect(border(chip({ kind: 'faulted', priority: 2 }))).toBe('var(--forge-hmi-alarm-unknown)'); cleanup()
  expect(border(chip({ kind: 'operator', priority: 'high' }))).toBe('')
})

// values.test.tsx
it.each([
  [undefined, 'good'], ['good', 'good'], ['Good', 'good'], ['Good_Unspecified', 'good'],
  ['Bad', 'bad'], ['Bad_NotFound', 'bad'], ['Bad_Stale', 'stale'], ['stale', 'stale'],
  ['Uncertain_LastKnownValue', 'uncertain'], [null, 'uncertain'], ['', 'uncertain'], [192, 'uncertain'], ['goodish?', 'uncertain'],
])('parseQuality(%o) is %s', (raw, q) => expect(parseQuality(raw)).toBe(q))
it.each([[null, '—'], [undefined, '—'], [{}, '—'], [0, '0'], [12.3456, '12.3456'], ['Open', 'Open'], [false, 'false'], ['', '']])(
  'formatValue(%o) is %s', (raw, out) => expect(formatValue(raw)).toBe(out))
const readout = (p: Partial<ValueReadoutProps>) => {
  const { componentProps } = createMockPerspectiveProps<ValueReadoutProps>({ label: 'Speed', value: 42.5, unit: 'rpm', quality: 'good', limitPriority: '', ...p })
  return render(<ValueReadoutComponent {...componentProps} />).getByTestId('forge-value-readout')
}
it('labels the value with its quality and limit', () => {
  expect(readout({})).toHaveAttribute('aria-label', 'Speed, 42.5 rpm'); cleanup()
  expect(readout({ quality: 'Bad_Stale', limitPriority: 'critical' })).toHaveAttribute('aria-label', 'Speed, 42.5 rpm, stale, priority 1 limit')
})
it('fills the box only for a limit, and marks an unreadable limit', () => {
  expect(readout({}).dataset.limit).toBeUndefined(); cleanup()
  expect(readout({ limitPriority: 'p3' }).dataset.limit).toBe('p3'); cleanup()
  expect(readout({ limitPriority: 3 }).dataset.limit).toBe('unknown')
})
it.each([['running', 'filled'], ['open', 'filled'], ['stopped', 'outline'], ['closed', 'outline'], ['transitioning', 'half'],
  ['outOfService', 'dashed'], ['interlocked', 'square'], [null, 'dotted'], ['nope', 'dotted']])('indicator %o is %s', (state, shape) => {
  const { componentProps } = createMockPerspectiveProps<StatusIndicatorProps>({ state, label: 'Feed' })
  expect(render(<StatusIndicatorComponent {...componentProps} />).getByTestId('forge-status-indicator').dataset.shape).toBe(shape)
})
```

- [ ] **Step 2: Run both files.** Expected: FAIL, modules not found.
- [ ] **Step 3: Implement `chips.ts` and `values.ts`.** Quality matches case-insensitively on the whole word or the part before `_`, except that `Bad_Stale` is stale. `layoutChips` drops unrecognised kinds and repeats first, and accepts a single string as one chip.
- [ ] **Step 4: Implement `Chip` and the three components.**
  - Text on a filled chip is `--forge-hmi-paper`. The faulted border colour is the custom property `--chip-alarm`, defaulting to `--forge-hmi-text`.
  - The chip font size is inherited from the root (default 12 px), so `style.fontSize` works.
  - Status Chip sets `data-mode={useHmiMode()}` on its root.
  - An unknown limit has a paper fill and a 3 px text-colour border.
  - With a limit fill, stale hatch lines are `color-mix(in srgb, <priority colour> 75%, X)`, where X is black under light text and white under dark text, so contrast only improves.
  - The half circle is filled on its right side. The indicator's accessible label is `label, state`, with `Interlocked` for that state.
- [ ] **Step 5: Run `npm run typecheck && npm test`.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: add Status Chip, Status Indicator and Value Readout`

---

### Task 6: Instrument Bubble and shared activation

**Files:**
- Create: `web/src/shared/hmi/activate.ts`, `web/src/components/instrument-bubble/InstrumentBubble.tsx`, `web/src/test/hmi/bubble.test.tsx`

**Interfaces:**
- Produces: `activateProps(interactive: boolean, fire: () => void): { role: 'button' | 'img'; tabIndex?: 0; onClick?: …; onKeyDown?: … }`. Enter and Space call `preventDefault()`, and `event.repeat` is ignored.
- Produces `InstrumentBubbleComponent`, `InstrumentBubbleMeta`, `InstrumentBubbleProps { letters: string; number: string; sharedDisplay: boolean; interactive: boolean; selected: boolean }`, type `forge.ui.instrument-bubble`, test id `forge-instrument-bubble`, default size 48 × 48.

- [ ] **Step 1: Write the failing tests**

```tsx
const bubble = (p: Partial<InstrumentBubbleProps> = {}) => {
  const h = createMockPerspectiveProps<InstrumentBubbleProps>({ letters: 'TI', number: '101', sharedDisplay: false, interactive: true, selected: false, ...p })
  return { el: render(<InstrumentBubbleComponent {...h.componentProps} />).getByTestId('forge-instrument-bubble'), events: h.events }
}
it('fires onClick by mouse, Enter and Space with its own identity', () => {
  const { el, events } = bubble()
  fireEvent.click(el); fireEvent.keyDown(el, { key: 'Enter' }); fireEvent.keyDown(el, { key: ' ' }); fireEvent.keyDown(el, { key: 'a' })
  expect(events).toEqual(Array(3).fill({ name: 'onClick', payload: { letters: 'TI', number: '101' } }))
})
it('a held key fires once', () => {
  const { el, events } = bubble()
  fireEvent.keyDown(el, { key: 'Enter' }); fireEvent.keyDown(el, { key: 'Enter', repeat: true })
  expect(events).toHaveLength(1)
})
it('is an image, not a button, when not interactive', () => {
  const { el, events } = bubble({ interactive: false })
  fireEvent.click(el)
  expect(events).toEqual([]); expect(el).toHaveAttribute('role', 'img'); expect(el).not.toHaveAttribute('tabindex')
})
it('marks shared display and selection, and shortens long text but not its label', () => {
  const { el } = bubble({ letters: 'ABCDEFGH', sharedDisplay: true, selected: true })
  expect(el.querySelector('[data-part="shared"]')).not.toBeNull()
  expect(el).toHaveAttribute('data-selected', 'true')
  expect(el).toHaveTextContent('ABCDE…')
  expect(el).toHaveAttribute('aria-label', 'ABCDEFGH-101, shared display')
})
```

- [ ] **Step 2: Run the file.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** An SVG on a `0 0 48 48` grid: circle radius 21 at the centre, letters over number. Text is 13 units up to 4 characters, 9 units for 5 or 6, and longer text shows its first 5 plus `…`. `sharedDisplay` adds a square around the circle and a centre line, both in `data-part="shared"`. The selected ring and the focus ring are CSS outlines on the root.
- [ ] **Step 4: Run `npm run typecheck && npm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add Instrument Bubble`

---

### Task 7: Device Tile

**Files:**
- Create: `web/src/components/device-tile/DeviceTile.tsx`, `device-tile.css`, `web/src/test/hmi/tile.test.tsx`, `web/src/test/hmi/no-literals.test.ts`

**Interfaces:**
- Consumes: everything produced by Tasks 2 to 6.
- Produces `DeviceTileComponent`, `DeviceTileMeta`, type `forge.ui.device-tile`, test id `forge-device-tile`, default size 160 × 128, and
  `DeviceTileProps { symbol, state, rotation, chips, alarm, value, quality: unknown; variant, tag, unit, readout: string; interactive, selected: boolean }`.
- Produces parts for tests: `data-part="stage"`, `"tile"`, `"alarm-frame"`, `"chips"`, `"readout"`.

**Geometry.** `u` is 1/48 of the tile edge, and the stage is centred in the box.

| `readout` | Stage (u) | Box for 40 px | 48 px | 56 px | 64 px |
|---|---|---|---|---|---|
| `below`, `above` | 160 × 128 | 134 × 107 | 160 × 128 | 187 × 150 | 214 × 171 |
| `left`, `right` | 224 × 72 | 187 × 60 | 224 × 72 | 262 × 84 | 299 × 96 |
| `none` | 160 × 72 | 134 × 60 | 160 × 72 | 187 × 84 | 214 × 96 |

The tile is 48u at the stage centre and the symbol 33.6u at the tile centre. The mark is 18u, centred on the top-right corner. Chips are 12u high with an 8.5u font and 2u gaps, centred on the bottom edge and starting 4u left of the tile. The alarm frame is 3u. The readout plate is at most 30u high, starts 8u below or above the tile or 12u beside it, and is at most 160u or 74u wide.

- [ ] **Step 1: Write the failing tests**

```tsx
const base: DeviceTileProps = { symbol: 'valve', state: 'open', rotation: 0, variant: 'tile', chips: [], alarm: null, tag: 'XV-201', value: 'Open', unit: '', quality: 'good', readout: 'below', interactive: false, selected: false }
const tile = (p: Partial<DeviceTileProps> = {}) => {
  const h = createMockPerspectiveProps<DeviceTileProps>({ ...base, ...p })
  const el = render(<DeviceTileComponent {...h.componentProps} />).getByTestId('forge-device-tile')
  return { el, events: h.events, part: (n: string) => el.querySelector<HTMLElement>(`[data-part="${n}"]`) }
}
const geometry = (t: ReturnType<typeof tile>) => {
  const s = t.part('stage')!
  return [s.className, s.getAttribute('style'), s.dataset.readout, s.dataset.variant, t.part('tile')!.className, t.part('tile')!.getAttribute('style')]
}
it('live props never change the geometry', () => {
  const before = geometry(tile()); cleanup()
  for (const live of [
    { state: null }, { state: 'running' }, { chips: ['program', 'override', 'maintenance', 'bypassed'] }, { alarm: { priority: 'p1', state: 'unackActive' } },
    { tag: 'A very long tag name that will not fit' }, { tag: '', value: '' }, { value: null }, { quality: 'bad' }, { selected: true },
  ]) { expect(geometry(tile(live))).toEqual(before); cleanup() }
})
it('reads everything out in one label', () => {
  expect(tile({ symbol: 'pump', state: 'running', tag: 'P-101', value: 42.5, unit: 'rpm', quality: 'stale',
    chips: ['operator', 'interlocked', 'auto', 'forced'], alarm: { priority: 'p2', state: 'unackActive' } }).part('tile')!.closest('[aria-label]'))
    .toHaveAttribute('aria-label', 'P-101, Pump, Running, Operator, Interlocked, Auto, Forced, Priority 2 alarm, unacknowledged, 42.5 rpm, stale')
})
it('shows two chips and a count when there are more than three', () => {
  expect([...tile({ chips: ['operator', 'interlocked', 'auto', 'forced'] }).part('chips')!.children].map((c) => c.textContent)).toEqual(['ILK', 'FRC', '+2'])
})
it.each([['unackActive', true, true], ['ackActive', true, false], ['unackCleared', false, false], ['shelved', false, false], ['suppressed', false, false]])(
  'alarm %s: frame %s, blinking %s', (state, frame, blink) => {
    const t = tile({ alarm: { priority: 'p1', state } })
    expect(t.part('alarm-frame') !== null).toBe(frame)
    expect(t.part('alarm-frame')?.classList.contains('is-unack') ?? false).toBe(blink)
    expect(t.el.querySelector('.forge-sidenav-alarm-svg')).not.toBeNull()
  })
it('an alarm with an unreadable priority still shows, on tiles and lines', () => {
  for (const variant of ['tile', 'line']) {
    const t = tile({ variant, alarm: { priority: 4, state: 'ackActive' } })
    expect(t.part('alarm-frame')).toHaveStyle({ '--frame': 'var(--forge-hmi-alarm-unknown)' }); cleanup()
  }
})
it('a null value is a dash, an unset value leaves only the tag, and none hides the readout', () => {
  expect(tile({ value: null }).part('readout')).toHaveTextContent('XV-201—'); cleanup()
  expect(tile({ value: '' }).part('readout')).toHaveTextContent(/^XV-201$/); cleanup()
  expect(tile({ readout: 'none' }).part('readout')).toBeNull()
})
it('survives nulls everywhere', () => {
  const t = tile({ symbol: null, state: null, rotation: null, chips: null, alarm: null, value: null, quality: null, tag: null as never, unit: null as never })
  expect(t.el).toHaveTextContent('?')
})
it('fires onClick once with its identity, only when interactive', () => {
  const on = tile({ interactive: true, state: 'OPEN' })
  fireEvent.click(on.part('tile')!)
  expect(on.events).toEqual([{ name: 'onClick', payload: { symbol: 'valve', tag: 'XV-201', state: 'open' } }]); cleanup()
  const off = tile(); fireEvent.click(off.part('tile')!); expect(off.events).toEqual([])
})
it('300 tiles start no timers', () => {
  const spies = (['setInterval', 'setTimeout', 'requestAnimationFrame'] as const).map((f) => vi.spyOn(window, f))
  const { componentProps } = createMockPerspectiveProps<DeviceTileProps>({ ...base, alarm: { priority: 'p1', state: 'unackActive' } })
  render(<>{Array.from({ length: 300 }, (_, i) => <DeviceTileComponent key={i} {...componentProps} />)}</>)
  spies.forEach((s) => expect(s).not.toHaveBeenCalled())
})
it('the reducer keeps null apart from missing', () => {
  const read = (path: string, d: unknown) => (path === 'state' || path === 'quality' ? null : d)
  const tree = { read, readString: read, readBoolean: read, readArray: read, readObject: read, readNumber: read } as never
  expect(new DeviceTileMeta().getPropsReducer(tree)).toMatchObject({ state: null, quality: null, value: '' })
})

// no-literals.test.ts: reads every .ts, .tsx and .css file in the seven component folders, shared/hmi/ and shared/AlarmMark.tsx
it.each(hmiSourceFiles)('%s has no colour literal', (file) =>
  expect(readFileSync(file, 'utf8')).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/))
```

- [ ] **Step 2: Run `npm test -- src/test/hmi/tile.test.tsx src/test/hmi/no-literals.test.ts`.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement the component and stylesheet.** The scaling is the part the tests cannot determine:

```css
.forge-hmi-tile { container-type: size; contain-intrinsic-size: 160px 128px; display: grid; place-items: center; pointer-events: none; }
.forge-hmi-tile[data-readout="left"], .forge-hmi-tile[data-readout="right"] { contain-intrinsic-size: 192px 72px; }
.forge-hmi-tile[data-readout="none"] { contain-intrinsic-size: 160px 72px; }
.forge-hmi-stage { position: relative; --u: min(100cqw / 160, 100cqh / 128); width: calc(var(--u) * 160); height: calc(var(--u) * 128); }
```

  `contain-intrinsic-size` is what keeps the tile from collapsing in an auto-sized flex item. The stage has matching rules for the other two layouts. The root sets `data-mode={useHmiMode()}`. The stage carries `activateProps` and the label. Only drawn parts get `pointer-events: auto`, and their clicks bubble to the stage. The frame and the mark use the existing `forge-alarm-blink` animation. Under reduced motion the frame is steady and gains an outer ring 2u outside it. The selected ring sits outside the frame, and the focus ring uses `--forge-accent`.

- [ ] **Step 4: Run `npm run typecheck && npm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add Device Tile`

---

### Task 8: Register the seven components in the module

**Files:**
- Create: `web/src/entries/<key>.ts` × 7, `common/src/main/resources/schemas/components/forge.ui.<key>/props.json` × 7, `common/src/main/resources/icons/<key>.svg` and `.png` × 7
- Modify: `web/scripts/build-bundles.mjs` (entries), `common/src/main/kotlin/io/forgeui/perspective/common/ForgeMeta.kt`, `ForgeComponents.kt`
- Test: `common/src/test/kotlin/io/forgeui/perspective/common/ForgeComponentsTest.kt`

**Interfaces:**
- Produces: `ForgeMeta.HMI_PALETTE_CATEGORY = "Forge HMI"`; `ForgeComponentSpec(…, paletteCategory: String = ForgeMeta.PALETTE_CATEGORY)`; specs `DEVICE_TILE`, `DEVICE_SYMBOL`, `STATUS_CHIP`, `ALARM_MARK`, `VALUE_READOUT`, `STATUS_INDICATOR`, `INSTRUMENT_BUBBLE`, appended to `ALL`.

- [ ] **Step 1: Change the Kotlin test.** Rename it to `all 36 components …`, use `hasSize(36)`, and add:

```kotlin
@Test
fun `the seven HMI components sit in their own palette category and the rest stay in Forge UI`() {
    val (hmi, rest) = ForgeComponents.ALL.partition { it.descriptor.paletteCategory() == "Forge HMI" }
    assertThat(hmi.map { it.id }).containsExactly(
        "forge.ui.device-tile", "forge.ui.device-symbol", "forge.ui.status-chip", "forge.ui.alarm-mark",
        "forge.ui.value-readout", "forge.ui.status-indicator", "forge.ui.instrument-bubble",
    )
    assertThat(rest.map { it.descriptor.paletteCategory() }.toSet()).containsExactly("Forge UI")
    assertThat(hmi.filter { it.events.map { e -> e.name } == listOf("onClick") }.map { it.id })
        .containsExactly("forge.ui.device-tile", "forge.ui.instrument-bubble")
}
```

- [ ] **Step 2: Run `./gradlew :common:test --console=plain`.** Expected: FAIL, size is 29.
- [ ] **Step 3: Add the specs, schemas and icons.** Schemas follow `forge.ui.stat-card/props.json`, with `style` last. Closed sets use `enum`. Live props also allow `"null"` in `type`. Defaults:

| Key | Defaults |
|---|---|
| `device-tile` | `symbol` pump, `state` unknown, `rotation` 0, `variant` tile, `chips` [], `alarm` {priority "", state unackActive}, `tag` "", `value` "", `unit` "", `quality` good, `readout` below, `interactive` false, `selected` false |
| `device-symbol` | `symbol` pump, `state` unknown, `rotation` 0 |
| `status-chip` | `kind` auto, `format` short, `label` "", `priority` "" |
| `alarm-mark` | `priority` p3, `state` ackActive, `note` "" |
| `value-readout` | `label` "", `value` null, `unit` "", `quality` good, `limitPriority` "" |
| `status-indicator` | `state` unknown, `label` "" |
| `instrument-bubble` | `letters` TI, `number` 101 (string), `sharedDisplay` false, `interactive` false, `selected` false |

  Icons match the existing ones: 24 × 24, stroke `#2563eb`, width 2. Render the PNGs with the Playwright already in `e2e/`, on a transparent background.

- [ ] **Step 4: Add the entries and bundles.** Global names: `ForgeDeviceTile`, `ForgeDeviceSymbol`, `ForgeStatusChip`, `ForgeAlarmMark`, `ForgeValueReadout`, `ForgeStatusIndicator`, `ForgeInstrumentBubble`.
- [ ] **Step 5: Run `./gradlew test zipModule --console=plain`, then `ls web/dist/forge-ui-{device-tile,device-symbol,status-chip,alarm-mark,value-readout,status-indicator,instrument-bubble}.{js,css}`.** Expected: BUILD SUCCESSFUL, 14 files, and an unsigned `.modl` in `build/`.
- [ ] **Step 6: Commit** `feat: register the HMI components in the module`

---

### Task 9: Showcase page and gateway test

**Files:**
- Create: `docker/projects/forge-ui-showcase/com.inductiveautomation.perspective/views/ShowcaseHmi/{view.json,resource.json}`
- Modify: the project's `page-config/config.json` (page `/hmi`, title `Forge UI Kit — HMI Primitives`), `e2e/tests/showcase.spec.ts`, `tools/perspective-css-gen.mjs`

**Interfaces:**
- Consumes: the built module (Task 8).
- The page has: a theme switch (`forge.ui.segmented`, writes `session.props.theme`); every symbol in every state; every chip short and long; every alarm priority and state, the unknown priority included; every quality and limit; every indicator; both bubbles; the three cards; the same tile row under `fg-hmi-colour-safe`, `fg-hmi-high-contrast` and no palette (with the theme switch, that is all four); a label named `LastClick` showing the last `onClick` payload's tag and state.

- [ ] **Step 1: Write the failing e2e test** `renders HMI primitives on /hmi`, collecting page and console errors as the other tests do:

```ts
const tiles = page.getByTestId('forge-device-tile')
await expect(tiles.first()).toBeVisible({ timeout: 30_000 })

// the tile is centred in its box whatever its live data, and never collapses in a flex container
for (const g of await tiles.evaluateAll((els) => els.map((el) => {
  const b = el.getBoundingClientRect(), t = el.querySelector('[data-part="tile"]')!.getBoundingClientRect()
  return { dx: b.x + b.width / 2 - t.x - t.width / 2, dy: b.y + b.height / 2 - t.y - t.height / 2, edge: t.width }
}))) {
  expect(Math.abs(g.dx)).toBeLessThan(0.6); expect(Math.abs(g.dy)).toBeLessThan(0.6); expect(g.edge).toBeGreaterThan(20)
}
// the widest three chips stay inside the box
const wide = tiles.filter({ hasText: 'P-109' })   // chips: maintenance, override, program
const [box, chips] = [(await wide.boundingBox())!, (await wide.locator('[data-part="chips"]').boundingBox())!]
expect(chips.x + chips.width).toBeLessThanOrEqual(box.x + box.width + 0.5)

// clicking the tile reports it, clicking the empty margin does not
const pump = tiles.filter({ hasText: 'P-101' })
await pump.locator('[data-part="tile"]').click()
await expect(page.getByText('Last click: P-101 running')).toBeVisible()
const pb = (await pump.boundingBox())!
expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-testid="forge-device-tile"]'), [pb.x + 3, pb.y + 3])).toBe(false)

// palettes apply by scope, and a live theme change reaches the bypass colour
const fill = (scope: string) => page.locator(`${scope} .forge-sidenav-alarm-wrap[data-priority="p1"] polygon`).first().evaluate((e) => getComputedStyle(e).fill)
expect(await fill('.psc-fg-hmi-colour-safe')).toBe('rgb(192, 84, 0)')
expect(await fill('.psc-fg-hmi-high-contrast')).toBe('rgb(213, 0, 0)')
const bypass = page.getByTestId('forge-status-chip').filter({ hasText: /^BYP$/ }).first().locator('.forge-hmi-chip')
await expect(bypass).toHaveCSS('background-color', 'rgb(180, 0, 180)')
await page.getByTestId('forge-seg-dark').click()
await expect(bypass).toHaveCSS('background-color', 'rgb(245, 144, 245)')

expect(pageErrors).toEqual([]); expect(consoleErrors).toEqual([])
```

- [ ] **Step 2: Run `npm ci && npx playwright install chromium` in `e2e/`, check that port 18088 is free, then run `make e2e-up e2e-test`.** Expected: the new test FAILS because `/hmi` does not exist, and the existing tests pass. If the port is taken, stop and ask the owner. Do not stop another project's container.
- [ ] **Step 3: Build the view.** Generate the repeated parts with a throwaway script and commit only the JSON. Put at least one tile in a flex container with `basis: auto` and no size.
- [ ] **Step 4: Teach the CSS scanner the new classes.** In `tools/perspective-css-gen.mjs`, a class starting `fg-hmi-` takes every rule from `utilities.css` whose selector list names it, so the values are not copied into `STATIC_RULES`. Check: `node tools/perspective-css-gen.mjs docker/projects/forge-ui-showcase/com.inductiveautomation.perspective/views build/hmi-scan.css && grep -c 'fg-hmi-' build/hmi-scan.css` prints a number above 0, and that file contains `--forge-hmi-panel:`.
- [ ] **Step 5: Run `make e2e`.** Expected: every Playwright test passes.
- [ ] **Step 6: Look at the page** in light and dark, and at 1280 and 1920 px wide, from Playwright screenshots saved outside the repo. Check for overlapping text, clipped chips and unreadable marks. Fix what is wrong and run Step 5 again.
- [ ] **Step 7: Commit** `test: add the HMI showcase page and gateway test`

---

### Task 10: Docs, counts and version

**Files:**
- Modify: `README.md` (lines 7, 11, 14, 166, 168, 170, 305, the component table, a v0.7 section), `docs/theming-and-styles.md` (lines 11, 29, 43, the canvas section, the stale "All 25" heading), `build.gradle.kts:13,50`, `web/package.json:3`, `web/package-lock.json:3,9`

- [ ] **Step 1: Update counts and version.** 29 → 36 and 0.6.0 → 0.7.0. The README's download link names the 0.7.0 file.
- [ ] **Step 2: Write the docs.**
  - README: seven table rows, the card classes, and a v0.7 section that says Side Nav and Breadcrumb alarm colours change, what they were, and that projects that set `--hmi-alarm-*` see no change.
  - `theming-and-styles.md`: the spec's Colours table, both palettes including P1, Task 7's box-size table, how to overlap boxes on pipes, that bare-number priorities show as unknown and how to map them, how `quality` reads Ignition's quality text, and that a live theme change is followed by link swap.
- [ ] **Step 3: Check.** `grep -rnE '\b(25|29)[ -]components?\b|All 2[59]\b|0\.6\.0' README.md docs/theming-and-styles.md build.gradle.kts web/package.json` prints nothing except history that names v0.6.0 on purpose.
- [ ] **Step 4: Run everything.** First delete `build/Forge-UI-Kit-Ignition83-0.6.0*.modl`, because the Dockerfile copies by wildcard and fails on two matches. Then `cd web && npm run typecheck && npm test`, then `./gradlew test zipModule --console=plain`, then `make showcase-zip e2e`. Expected: all pass, and the `.modl` is named `Forge-UI-Kit-Ignition83-0.7.0.unsigned.modl`.
- [ ] **Step 5: Read the whole branch diff for the anti-goal.** No company, site, PLC-library or process-specific name, in files or commit messages.
- [ ] **Step 6: Commit** `docs: document the HMI primitives and release 0.7.0`
- [ ] **Step 7: Hand back to the owner** with showcase screenshots, the draft release notes, and these owner steps: look at `/hmi`, drop each component from the Designer palette once, then approve the push and the release separately.
