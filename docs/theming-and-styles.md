# Ignition Themes, Style Classes & `stylesheet.css` Guide

Forge UI Kit components are built to work **with** Ignition Perspective's native styling system—never against it. There is **no global CSS reset (no Tailwind Preflight)**, so installing the module never alters native Ignition buttons, tables, inputs, popups, or existing Designer Style Classes.

---

## 1. How Ignition Perspective Themes Work With Forge

Ignition Perspective themes (`light`, `dark`, `light-cool`, `dark-warm`, `light-warm`, `dark-cool`, or your own custom Gateway theme under `data/modules/com.inductiveautomation.perspective/themes/`) publish CSS custom properties on `:root` (`--neutral-10` through `--neutral-100`, `--containerRoot`, `--border`, `--callToAction`, `--info`, `--qual-good`, `--warning`, `--error`, `--font-family`).

### CSS-Driven Components (All 36)
Every Forge component consumes semantic `--forge-*` tokens mapped directly onto Ignition's theme variables:

| Forge Token | Maps To Ignition Perspective Theme Variable |
|---|---|
| `--forge-bg` | `var(--containerRoot, var(--neutral-10, #ffffff))` |
| `--forge-surface` | `var(--neutral-20, #f8fafc)` |
| `--forge-surface-elevated` | `var(--neutral-10, #ffffff)` |
| `--forge-surface-hover` | `var(--neutral-30, #f1f5f9)` |
| `--forge-border` | `var(--border, var(--neutral-40, #cbd5e1))` |
| `--forge-text` | `var(--neutral-90, #0f172a)` |
| `--forge-text-muted` | `var(--neutral-60, #64748b)` |
| `--forge-accent` | `var(--callToAction, var(--info, #2563eb))` |
| `--forge-success` | `var(--qual-good, #16a34a)` |
| `--forge-warning` | `var(--warning, #d97706)` |
| `--forge-danger` | `var(--error, #dc2626)` |
| `--forge-font` | `var(--font-family, system-ui, sans-serif)` |

Switching `session.props.theme` at runtime (for example, `self.session.props.theme = "dark"`) updates all 36 components and all `fg-*` utility classes (`fg-card`, `fg-badge-*`, `fg-alert-*`, `fg-btn-*`) immediately with proper contrast—no page reload needed.

### ISA-101 / High-Performance HMI Token Cascade & Configurable Chrome (`forge.ui.side-nav`)
When a custom Perspective theme publishes ISA-101 chrome and alarm custom properties, `forge.ui.side-nav` adopts them automatically before falling back to `--forge-*` and Ignition's built-in variables:

| Side Nav Role | Cascade Order |
|---|---|
| Chrome background / foreground | `var(--hmi-chrome-bg, var(--forge-surface-elevated))` / `var(--hmi-chrome-fg, var(--forge-text))` |
| Secondary text | `var(--hmi-graphic-lineProcess, var(--forge-text-muted))` |
| Active / inset surface | `var(--hmi-surface-inset, var(--forge-surface))` |
| Panel border & accent | `var(--hmi-border-panel, var(--forge-border-subtle))` / `var(--hmi-chrome-accent, var(--forge-accent))` |
| Touch target row height | `var(--hmi-text-touchTarget, 48px)` in `drilldown` (`60px` in Daylight) / `36px` in `sections` (when `props.touchTargetPx == 0`) |
| Unack alarm blink rate | `calc(var(--hmi-motion-blinkUnack, 500ms) * 2)` full cycle (`500ms` on / `500ms` off, respecting `prefers-reduced-motion`; zero other animation in `drilldown` mode) |
| Chrome text casing | `var(--hmi-chrome-textTransform, none)` (sentence case by default; uppercase only when a brand theme sets it) |
| ISA-18.2 alarm priority marks (`P1`–`P4`, `D`) | `--hmi-alarm-p1`..`--hmi-alarm-p4`, `--hmi-alarm-diagnostic`, `--hmi-on-alarm-light` / `--hmi-on-alarm-dark` (light text on P1/P4, dark text on P2/P3/D, neutral row chrome). Fixed colours when not set, see [HMI primitives](#4-hmi-primitives) |

#### Alarm Counting & Priority Scale Contracts (`props.alarmAggregation`, `props.alarmPriorityScale`)
- **`alarmAggregation: "rollup"` (default):** Feed leaf equipment / UDT instance alarm records (array, `{ alarms: [...] }`, or keyed map). `forge.ui.side-nav` rolls up counts by strict path prefix (`path === prefix || path.startsWith(prefix + '/')`) and sums all leaves for the header summary strip.
- **`alarmAggregation: "exact"`:** Feed gateway pre-rolled-up counts keyed directly by menu path. Each row reads **only** its exact `path` key and the header summary reads only the root path (or `alarms.summary`), preventing double counting. Note: if neither `alarms.summary` nor a root-path entry is present in `exact` mode, the summary strip renders all zeros.
- **`alarmPriorityScale`:** Defaults to `"named"` (`p1`..`p4`, `critical`/`high`/`medium`/`low`, `diagnostic`/`diag`/`d`) so bare numeric values from Ignition (`1 = Low`, `4 = Critical`) can never be silently inverted. Set `"ignition"` (`4=P1..1=P4, 0=D`) or `"isa"` (`1=P1..4=P4, 5=D`) to parse numeric priorities explicitly.

In addition to CSS tokens and `props.style`, `forge.ui.side-nav` exposes first-class styling props that integrate directly with Ignition Perspective themes, Designer Style Classes, and Forge `fg-*` utilities:

- **Icons (`props.iconStyle` + per-item `icon` / `iconColor`):** Accepts built-in Lucide names (`"gauge"`, `"workflow"`, `"droplets"`), **Ignition Perspective native icon library paths** (`"material/tune"`, `"ignition/tag"`), or image/SVG URLs (`"/system/images/..."`). Configure `iconStyle: { show, size, strokeWidth, color, activeColor, container: "none" | "subtle" | "tinted" | "outlined", radius }`.
- **Brand Header:** Configure `showHeader`, `brandIcon`, `brandLogoUrl`, and `brandIconStyle` (`"tinted"` | `"solid"` | `"outlined"` | `"plain"` | `"none"`).
- **Visual Presets:** Choose `activeStyle` (`"left-bar"` | `"pill"` | `"filled"` | `"outline"`) and `surface` (`"default"` | `"subtle"` | `"elevated"` | `"inverted"` for a dark control-room rail on a light page).
- **Per-Slot Style Classes (`props.classNames`):** Apply Forge `fg-*` utilities or Ignition Designer Style Classes directly to internal slots (`header`, `search`, `sectionHead`, `item`, `activeItem`, `icon`, `badge`, `footer`) — both direct and Perspective `.psc-*` selectors are expanded automatically.

### Canvas & Code Editor Components (`ECharts 6`, `CodeMirror 6`)
Canvas/editor libraries don't read CSS variables directly, so leaving `props.theme = "auto"` makes them follow the Ignition theme. Perspective changes theme during a session by swapping a stylesheet `<link>` in `<head>`. Forge listens for that link to load, and for changes to the class, style and `data-theme` of `<html>`, then flips:
- **ECharts 6** between light and dark palettes
- **CodeMirror 6** between light syntax highlighting and One Dark

---

## 2. Using Ignition Designer Style Classes & Inline `props.style`

Every Forge component passes Ignition's `emit(...)` props straight onto its root DOM node:
- **Designer Style Classes (`Styles/` folder):** Assign any built-in or project Style Class to `props.style.classes` exactly like a native IA component.
- **Mixing Style Classes + `fg-*` utilities:** Combine them freely in `props.style.classes`, e.g.:
  ```json
  "style": {
    "classes": "Plant/EquipmentPanel fg-p-4 fg-gap-3"
  }
  ```
- **Inline `props.style`:** Padding, borders, shadows, flex sizing, colors, and typography set in Designer's Style Editor apply normally.

---

## 3. Using Perspective's Advanced Stylesheet (`stylesheet.css`)

Ignition loads your project's `com.inductiveautomation.perspective/stylesheet/stylesheet.css` **after** module CSS resources, so your project stylesheet always wins the cascade cleanly.

### A. Brand / Theme Skinning Across All 36 Components
Override any `--forge-*` variable in `stylesheet.css` to globally restyle every Forge component:

```css
/* Make all Forge components sharper and match a custom brand color */
:root {
  --forge-radius: 4px;
  --forge-radius-lg: 6px;
  --forge-accent: #0ea5e9;
}

/* Optional per-theme override when Ignition switches to dark mode */
[data-theme="dark"] {
  --forge-surface-elevated: #1e293b;
}
```

### B. Using `fg-*` Utilities on Views Without Forge Components
When a View contains at least one `forge.ui.*` component, the module automatically loads `/res/forge-ui/forge-ui-utilities.css` once per session. To make `fg-*` classes available on **every** View in your project (even Views with only native IA components), add one line at the top of `stylesheet.css`:

```css
@import url("/res/forge-ui/forge-ui-utilities.css");
```

### C. Purged Offline Utilities, Full Tailwind CSS v4, or Dart Sass / SCSS
Because Ignition Perspective automatically prefixes every `style.classes` token with `.psc-` (so `style.classes: "fg-card fg-p-4"` renders as `class="psc-fg-card psc-fg-p-4"`), Forge ships `tools/perspective-css-gen.mjs` and ready-to-use Tailwind v4 / SCSS starters in `tools/perspective-tailwind-scss/`:

```sh
# 1. Zero-dependency scanner: emit ONLY the fg-* classes referenced in your view.json files
node tools/perspective-css-gen.mjs \
  /path/to/project/com.inductiveautomation.perspective/views \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css

# 2. Full Tailwind CSS v4 (zero-preflight, prefix(fg)) -> Perspective .psc-* stylesheet.css
npx @tailwindcss/cli -i tools/perspective-tailwind-scss/forge-tailwind.css -o /tmp/tw.css --minify
node tools/perspective-css-gen.mjs --rewrite-psc /tmp/tw.css \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css

# 3. Dart Sass / SCSS -> Perspective .psc-* stylesheet.css
npx sass tools/perspective-tailwind-scss/forge-theme.scss /tmp/theme.css --no-source-map
node tools/perspective-css-gen.mjs --rewrite-psc /tmp/theme.css \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css
```

---

## 4. HMI Primitives

Device Tile, Device Symbol, Status Chip, Alarm Mark, Value Readout, Status Indicator and Instrument Bubble share one set of colours with Side Nav, Breadcrumb and the `fg-hmi-card` classes.

### A. Colours
Set any of these in `stylesheet.css` or a custom theme, on `:root` or on any container. A value set on a container applies to everything inside it.

| Role | Variable | When not set |
|---|---|---|
| Text, outlines, filled chips | `--hmi-graphic-text` | `--forge-text` |
| Secondary text | `--hmi-graphic-lineProcess` | `--neutral-70`, then `--forge-text-muted` |
| Tile and chip background | `--hmi-surface-raised` | `--forge-surface-elevated` |
| Card background | `--hmi-surface-panel` | `--forge-surface` |
| Thin border | `--hmi-border-subtle` | `--forge-border` |
| Running, open | `--hmi-device-running` | `--neutral-80`, then `#3B3B39` |
| Stopped, closed | `--hmi-device-stopped` | `--neutral-10`, then `#FFFFFF` |
| Transitioning | `--hmi-device-transitioning` | `--neutral-50`, then `#9A9A9A` |
| Out of service | `--hmi-device-outOfService` | `--neutral-40`, then `#B0B0B0` |
| Static equipment | `--hmi-graphic-vesselFill` | `--neutral-30`, then `#CFCFCF` |
| Alarm P1, P2, P3, P4 | `--hmi-alarm-p1` to `--hmi-alarm-p4` | `#D50000`, `#FF7A00`, `#FFD600`, `#B400B4` |
| Diagnostic alarm | `--hmi-alarm-diagnostic` | `#5DA9E9` |
| Text on P1 and P4 | `--hmi-on-alarm-light` | `#FFFFFF` |
| Text on P2, P3 and diagnostic | `--hmi-on-alarm-dark` | `#1D1D1D` |
| Bypassed | `--hmi-badge-bypass` | `#B400B4` in light, `#F590F5` in dark |
| Forced, maintenance | `--hmi-badge-forced`, `--hmi-mode-maintenance` | the bypassed colour |
| Bad, stale, uncertain quality | `--hmi-quality-bad`, `--hmi-quality-stale`, `--hmi-quality-uncertain` | `--forge-text-muted` |

The alarm colours do not follow `--error`, `--warning` or `--info`, because in the stock themes some of those are too hard to read as an alarm mark.

### B. Palettes
Put one of these in `style.classes` of a view or container. Everything inside follows, Side Nav and Breadcrumb included.

| Class | What it sets |
|---|---|
| `fg-hmi-colour-safe` | Colours that hold up better with colour-vision deficiency: P1 `#C05400`, P2 `#E69F00`, P3 `#F0E442`, P4 `#0072B2`, diagnostic `#56B4E9`, bypassed `#0072B2` in light and `#56B4E9` in dark |
| `fg-hmi-high-contrast` | Black on white for bright surroundings, whatever the Ignition theme. Alarm colours stay the same |

P1 in `fg-hmi-colour-safe` is orange-brown, not red. Tell operators before you turn it on. Priority is also shown by shape and number in every palette.

### C. Device Tile box sizes
There is no size prop. The drawing scales to the component's box, and the tile is always in the centre of it. These boxes give the four usual tile sizes, in pixels:

| `readout` | 40 px tile | 48 px tile | 56 px tile | 64 px tile |
|---|---|---|---|---|
| `below`, `above` | 134 × 107 | 160 × 128 | 187 × 150 | 214 × 171 |
| `left`, `right` | 187 × 60 | 224 × 72 | 262 × 84 | 299 × 96 |
| `none` | 134 × 60 | 160 × 72 | 187 × 84 | 214 × 96 |

- **On pipes:** draw the pipe to the centre of the box. The box is larger than the tile, to keep room for chips, the alarm mark and the readout. That empty margin lets clicks through, so a box may lie over pipes and other boxes.
- **In a flex container:** set `basis` and a height. Like every Forge component, a tile with neither fills its row, and in a wrapping row it comes out too large and cut off.

### D. Alarm priority
`priority` takes `p1` to `p4`, `critical`, `high`, `medium`, `low` and `diagnostic`. Empty means no alarm.

A bare number shows as `?`, because Ignition counts up to 4 = Critical while P1 is the most important. Map Ignition's number in the binding:

```
if({view.custom.alarmActive},
   case({view.custom.alarmPriority}, 4, "critical", 3, "high", 2, "medium", 1, "low", 0, "diagnostic", "?"),
   "")
```

The last `"?"` keeps an alarm on screen when its priority cannot be read.

### E. Quality
`quality` takes `good`, `bad`, `stale` and `uncertain`, or Ignition's own quality text:

| Text | Reads as | Look |
|---|---|---|
| Not set, `Good`, `Good_*` | good | plain |
| `Bad_Stale` | stale | hatched |
| Other `Bad*`, and `Error*` | bad | crossed box with a heavier border, number struck through |
| `Uncertain*`, null, a number or anything else | uncertain | dotted border |

A diagnostic message after the name, as in `Bad_NotFound("...")`, is ignored.

On a Device Tile, quality shows on the readout, so a tile with `readout: "none"` does not show it. There, bind `state` so that it is null when the signal is bad. The symbol then draws as unknown.

### F. Symbols
Device Tile and Device Symbol take these in `symbol`.

| Group | With a state | Static |
|---|---|---|
| Rotating and process equipment | `pump`, `motor`, `fan`, `compressor`, `agitator`, `heater` | `tank`, `vessel`, `agitatedVessel`, `column`, `condenser`, `heatExchanger`, `filter`, `cyclone` |
| Valves | `valve`, `controlValve`, `ballValve`, `butterflyValve`, `threeWayValve`, `rotaryValve` | `checkValve`, `reliefValve` |
| Bulk and grain handling | `conveyor`, `dragConveyor`, `screwConveyor`, `bucketElevator`, `slideGate`, `diverter`, `distributor`, `hammerMill`, `rollerMill`, `screener`, `dryer`, `dustCollector` | `silo`, `grainBin`, `hopper`, `receivingPit`, `scale`, `truckScale`, `truck`, `railcar` |

A static symbol has one neutral fill and ignores `state`. A `symbol` that is not in the table draws as a square with `?`.

#### Orientation
`rotation` turns any symbol clockwise by 0, 90, 180 or 270 degrees. `mirror` swaps its left and right before that. A pump's feet and a motor's letter stay upright. This is how each symbol points with neither set:

| Symbol | At `rotation` 0 | With `mirror` |
|---|---|---|
| `pump` | Discharge up, on the right | Discharge up, on the left |
| `fan` | Outlet to the right, at the top | Outlet to the left, at the top |
| `compressor` | Narrows to the right | Narrows to the left |
| `agitator` | Drive on top, impeller below | Same |
| `valve`, `controlValve` | Line across, handle or actuator up | Same |
| `threeWayValve` | Line across, third port down, handle up | Same |
| `ballValve` | Line across | Same |
| `butterflyValve` | Line across, disc rising to the right | Disc rising to the left |
| `rotaryValve` | Line up and down | Same |
| `checkValve` | Line across, diagonal rising to the right | Diagonal rising to the left |
| `reliefValve` | Inlet below, outlet to the right | Outlet to the left |
| `slideGate` | Line up and down, actuator on the right | Actuator on the left |
| `diverter`, `distributor` | Inlet on top, outlets below | Same |
| `conveyor`, `dragConveyor`, `screwConveyor` | Across | Same direction |
| `bucketElevator` | In at the bottom left, out at the top right | In at the bottom right, out at the top left |
| `screener` | Deck falling to the right | Deck falling to the left |
| `cyclone` | Inlet on the left | Inlet on the right |
| `condenser` | Nozzles at the top left and bottom right | Top right and bottom left |
| `heater`, `heatExchanger` | Line across | Same |
| `vessel`, `column` | Upright. Use 90 for a horizontal one | Same |
| `truck` | Facing right | Facing left |

The other symbols turn too, but are normally left upright.

A pump or fan has eight discharge positions. The pump starts up and the fan starts to the right, so the same angle points them differently:

| Discharge points | Up | Right | Down | Left |
|---|---|---|---|---|
| `pump`, mirrored or not | 0 | 90 | 180 | 270 |
| `fan` | 270 | 0 | 90 | 180 |
| `fan` with `mirror` | 90 | 180 | 270 | 0 |

### G. Chips
Device Tile shows short chips. Status Chip shows either, by `format`. Every kind in `chips` or `kind`, with its short text:

| Command source | Mode | Condition |
|---|---|---|
| `program` PRG | `auto` A | `interlocked` ILK |
| `operator` OPR | `manual` M | `bypassed` BYP |
| `maintenance` MNT | `cascade` C | `forced` FRC |
| `override` OVR | | `outOfService` OOS |
| `hand` HND | | `faulted` FLT |

A tile shows up to three. With more, the two most important show, followed by a count such as `+2`.
