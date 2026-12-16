# Forge UI Kit (Ignition 8.3)

[![Build](https://github.com/Crucible-Software/forge-ui-kit/actions/workflows/build.yml/badge.svg)](https://github.com/Crucible-Software/forge-ui-kit/actions/workflows/build.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Ignition](https://img.shields.io/badge/Ignition-8.3%2B-orange.svg)](https://inductiveautomation.com/)

Open-source (MIT) industrial UI component suite (**36 components**) + auto-loaded zero-preflight **`fg-*` utility CSS & shadcn style kit** for **Ignition 8.3 Perspective**—featuring an upgraded virtualized Data Grid (Excel-style column filters with live counts, responsive `+N` column auto-collapse with key/value detail rows, zero-dependency Excel `.xlsx`/CSV/PDF exports, pinned columns, footer summaries & selection-gated row actions), workspace primitives (**User Profile** card/chip/drawer, **Stat Card**, **Segmented Control**, **Asset Breadcrumb**), a dual-mode **Side Navigation** bar (sticky collapsible rail + ISA-95/ISA-101 equipment hierarchy drilldown with ISA-18.2 alarm rollups, env switcher & built-in user profile popover), **HMI primitives** for P&ID-style screens (device tiles and symbols, mode and status chips, alarm marks, readouts, instrument bubbles), IEC 61131-3 / ISA-88 SFC monitoring, a full shadcn/Radix overlay pack, Apache ECharts 6, MapLibre GL, CodeMirror 6, Tailwind v4 / SCSS tooling, and idiomatic typed Python Gateway delegates.

## Quick Start

1. Download the signed **`Forge-UI-Kit-Ignition83-0.7.0.modl`** from [GitHub Releases](https://github.com/Crucible-Software/forge-ui-kit/releases/latest) and install it via **Gateway → Config → Modules → Install or Upgrade a Module** (accept the **Crucible Software** self-signed module certificate on first install—no `ignition.conf` edits or `allowunsignedmodules` flag required).
   - Signing certificate: `CN=Crucible Software, O=Crucible Software, C=US` (RSA-4096 / SHA-256)
   - SHA-256 fingerprint: `00:06:16:67:C9:B5:46:5F:EE:23:67:1E:4A:80:06:E1:39:A4:72:F6:FF:48:27:DE:38:1A:67:2C:69:85:84:E1`
2. *(Optional)* Download **`forge-ui-showcase-project.zip`** from the same release and import it via **Gateway → Config → Projects → Import** to explore all 36 components + live `fg-*` utility CSS across `/`, `/v2`, `/v3`, `/sidenav`, `/v6`, and `/hmi`.

---

## What's New in v0.7

Seven HMI primitives in their own **Forge HMI** palette category. They are the parts that go on a process screen: device symbols (42, from pumps and valves to bucket elevators and grain bins), chips, alarm marks and readouts. The screen itself, with its pipes and layout, stays in your Perspective views. See them all on `/hmi` in the showcase project, and read [HMI primitives](docs/theming-and-styles.md#4-hmi-primitives) for colours, palettes and box sizes.

**Changed: the alarm colours in Side Nav and Breadcrumb.** P1, P3 and diagnostic marks used to take the Ignition theme's `--error`, `--warning` and `--info`. With the stock themes some of those were hard to read, and P3 turned brown. The marks now have fixed colours in every theme:

| Priority | Variable | Before | Now |
|---|---|---|---|
| P1 | `--hmi-alarm-p1` | `--error`, then `#D50000` | `#D50000` |
| P2 | `--hmi-alarm-p2` | `#FF7A00` | unchanged |
| P3 | `--hmi-alarm-p3` | `--warning`, then `#FFD600` | `#FFD600` |
| P4 | `--hmi-alarm-p4` | `#B400B4` | unchanged |
| Diagnostic | `--hmi-alarm-diagnostic` | `--info`, then `#5DA9E9` | `#5DA9E9` |

A project that sets `--hmi-alarm-*` sees no change. To keep the old colours, set them yourself, for example `--hmi-alarm-p1: var(--error)`.

When the operating system asks for reduced motion, an unacknowledged mark now stands still with a ring around it, so it can still be told from an acknowledged one.

**Changed: ECharts and Code Editor with `theme: "auto"`.** Both now follow a theme change during a session. Charts also use their dark colours under a dark theme, where they used to stay light.

---

## UI Walkthroughs

### v0.7 — HMI Primitives (`/hmi`)

Recorded live against **Ignition 8.3.3**: clicking a tile by mouse and by keyboard, the bulk and grain handling tiles, both palettes, all 42 symbols, chips, alarm marks and readouts, then the same page after a live switch to the dark theme:

![Forge UI Kit v0.7 HMI Primitives Walkthrough](docs/media/walkthrough-hmi.gif)

> Full-resolution recording: [docs/media/walkthrough-hmi.mp4](docs/media/walkthrough-hmi.mp4)

### v0.6 — Operations & Inventory Workspace (`forge.ui.data-grid` v2, `forge.ui.user-profile`, `forge.ui.stat-card`, `forge.ui.segmented`, `forge.ui.breadcrumb` & `forge.ui.side-nav` Workspace Slots)

Interactive recording captured live against **Ignition 8.3.3** exercising the upgraded **Data Grid v2** (responsive `+N` hidden-column pill + auto-generated detail drawer, Excel-style per-column filter popover with operator dropdown & live distinct counts, quick-filter status bar, selection-gated row actions, pinned columns, sticky footer `Total`, and zero-dependency Excel `.xlsx` / CSV / PDF exports) alongside the **Ignition User Profile** chip & slide-over drawer (auth status, IdP, roles, collapsible Security Levels, live `session.props.theme` switcher, live `session.props.id` diagnostics & Switch User / Sign Out), **Stat Card** KPIs with sparklines, **Segmented** tab selectors, **Asset Breadcrumb** with sibling switcher & ISA-18.2 alarm marks, and **Side Nav** environment switcher + user profile popover in both Light and Dark themes:

![Forge UI Kit v0.6 Operations Workspace Walkthrough](docs/media/walkthrough-v6.gif)

> Full-resolution recording: [docs/media/walkthrough-v6.mp4](docs/media/walkthrough-v6.mp4)

### v0.5 — Side Nav (`forge.ui.side-nav`): Sticky Rail + ISA-95 / ISA-101 Equipment Hierarchy Drilldown

Interactive recording captured live against **Ignition 8.3.3** exercising both `mode: "sections"` (sticky folding section headers, `Ctrl+K` keyword search, 58px collapsed icon rail with floating flyout, badges, disabled rows) and `mode: "drilldown"` (ISA-95 Plant → Area → 2-Column Unit Grid → EM → CM hierarchy, ISA-18.2 shape+number alarm summary & prefix rollups, stacked parent breadcrumbs, zero-motion ISA-101 mode) plus live Ignition Dark Theme switching:

![Forge UI Kit v0.5 Side Nav Walkthrough](docs/media/walkthrough-sidenav.gif)

> Full-resolution recording: [docs/media/walkthrough-sidenav.mp4](docs/media/walkthrough-sidenav.mp4)

### v0.3 — shadcn Pack 2 (Dropdown, Context Menu, Popover, Alert Dialog, Tabs, Accordion) & Auto-Loaded `fg-*` Utility CSS

Interactive recording captured live against **Ignition 8.3.3** exercising all 6 new shadcn/Radix components (with live embedded Perspective Views inside Popover, Context Menu, Tabs, and Accordion) plus native Ignition Perspective components styled purely with auto-loaded `.psc-fg-*` utility classes:

![Forge UI Kit v0.3 shadcn & CSS Walkthrough](docs/media/walkthrough-v3.gif)

> Full-resolution recording: [docs/media/walkthrough-v3.mp4](docs/media/walkthrough-v3.mp4)

### v0.2 — SFC Monitor, Data Grid, shadcn Overlays, Gantt, Split Pane, CodeMirror 6 & Dropzone

![Forge UI Kit v0.2 UI Walkthrough](docs/media/walkthrough-v2.gif)

> Full-resolution recording: [docs/media/walkthrough-v2.mp4](docs/media/walkthrough-v2.mp4)

### Core Suite — Pickers, ECharts 6, Flow Diagram, Zoom & Pan, Calendar, Rich Text & MapLibre GL

![Forge UI Kit Core UI Walkthrough](docs/media/walkthrough.gif)

> Full-resolution recording: [docs/media/walkthrough.mp4](docs/media/walkthrough.mp4)

## Screenshots

### HMI Primitives (`/hmi`) — Device Tiles with Mode and Status Chips, Alarm Marks and Readouts
![Device tiles with chips, alarm marks, quality and the four tile sizes](docs/media/showcase-hmi-tiles.png)

### HMI Primitives — All 42 Device Symbols
![Device symbols in each state, and static equipment](docs/media/showcase-hmi-symbols.png)

### Operations & Inventory Workspace (`/v6`) — Side Nav Slots, Asset Breadcrumb, KPI Stat Cards, Segmented Control & Data Grid v2 (`+4` Responsive Detail Row)
![Operations Workspace with Side Nav env switcher, Asset Breadcrumb, Stat Cards with sparklines, Segmented tabs, and Data Grid v2](docs/media/showcase-v6-workspace.png)

### Data Grid v2 — Excel-Style Per-Column Filter Popover (Operator Select, Value Search, `(Select all)` & Live Row Counts)
![Data Grid v2 Excel-style column filter popover with distinct value counts](docs/media/showcase-v6-column-filter.png)

### Ignition User Profile Pane (`forge.ui.user-profile`) — Auth Status, IdP, Roles, Security Levels, Live Theme Switcher & Session Diagnostics
![Ignition User Profile slide-over drawer with roles, security levels, theme switcher, and live session ID](docs/media/showcase-v6-user-profile.png)

### Operations Workspace (`/v6`) — Live Ignition Dark Theme (`session.props.theme = "dark"`)
![Operations Workspace automatic dark theme sync](docs/media/showcase-v6-dark.png)

### Side Nav (`forge.ui.side-nav`) — Expanded Sticky Sections Sidebar + ISA-95 / ISA-101 Drilldown Drawer
![Side Nav dual mode: sections sidebar and ISA-95 drilldown drawer with ISA-18.2 alarm rollups](docs/media/showcase-sidenav-expanded.png)

### Side Nav — Collapsed 58px Icon Rail with Hover/Click Flyout & Deep Control Module Drilldown
![Side Nav collapsed icon rail with floating flyout popover](docs/media/showcase-sidenav-rail-search.png)

### Side Nav — Live Ignition Dark Theme (`session.props.theme = "dark"`)
![Side Nav automatic dark theme sync](docs/media/showcase-sidenav-dark.png)

### shadcn Tabs, Accordion (live embedded View) & Auto-Loaded Zero-Preflight `fg-*` Utility CSS on Native Perspective Components
![shadcn Tabs, Accordion, and Auto-Loaded Zero-Preflight fg-* Utility CSS](docs/media/showcase-v3-shadcn-css.png)

### Native Ignition Dark Theme (`session.props.theme = "dark"`) — Automatic Theme Sync
![Ignition Dark Theme automatic sync across shadcn components, embedded Views, and fg-* utilities](docs/media/showcase-v3-dark-theme.png)

### Anchored Radix Popover (live embedded View), Dropdown Menu & Right-Click Context Menu
![Anchored Popover with live Perspective View](docs/media/showcase-v3-popover.png)

### Safety-Interlocked Alert Dialog (`ABORT` phrase confirmation)
![Alert Dialog with ABORT safety confirmation phrase](docs/media/showcase-v3-alert-dialog.png)

### shadcn Overlays — Combobox, Radix Sheet (with live embedded Perspective View) & Sonner Toaster
![Combobox, Radix Sheet Drawer with live Perspective View, and Toaster](docs/media/showcase-v2-overlays.png)

### Keyboard-First Command Palette (`⌘K` / `Ctrl+K`) & Sonner Toaster
![Command Palette dialog](docs/media/showcase-v2-cmdk.png)

### Batch SFC Monitor & Virtualized Data Grid (with live expanded Perspective View)
![SFC Monitor and Data Grid](docs/media/showcase-v2-sfc-grid.png)

### Gantt Scheduler, Resizable Split Pane (dual live Perspective Views), CodeMirror 6 & File Dropzone
![Gantt, Split Pane, Code Editor, and File Dropzone](docs/media/showcase-v2-gantt-split-tools.png)

### Pickers, ECharts 6 & Flow Diagram (with live embedded Perspective View)
![DateTime Range Picker, Cascader, ECharts 6, and Flow Diagram](docs/media/showcase-top.png)

### Flow Diagram (ELK Auto Layout) & Zoom & Pan Container
![Flow Diagram and Zoom & Pan](docs/media/showcase-flow-zoom.png)

### Calendar (RRULE Recurrence), TipTap Rich Text Editor & MapLibre GL Map (with live View Popup)
![Calendar, Rich Text Editor, and MapLibre GL Map](docs/media/showcase-bottom.png)

---

## Components (`forge.ui.*`)

Each component compiles to its own per-component UMD asset (`/res/forge-ui/forge-ui-<key>.{js,css}`) with a dedicated Designer palette icon, so Perspective lazy-loads **only** the JavaScript and CSS for components actually present on a View.

### Industrial Monitoring, Scheduling & Data

| Component | Type ID | Library | Highlights |
|---|---|---|---|
| **SFC Monitor** | `forge.ui.sfc-monitor` | `@xyflow/react` + `elkjs` | IEC 61131-3 / Ignition SFC & ISA-88 live viewer: Begin/Action/Transition/Parallel/Enclosing/Jump/End steps, active elapsed timers, transition expression badges, live step inspector, operator Pause/Resume/Cancel/Force actions |
| **Data Grid** | `forge.ui.data-grid` | `@tanstack/react-table` + `@tanstack/react-virtual` | Auto-inferred columns when `columns` is empty, Excel-style per-column filter popover (operators, value search, `(Select all)` + live row counts), responsive `+N` column auto-collapse with multi-column key/value detail drawer, zero-dependency **Excel (`.xlsx`), CSV, and PDF** exports, rich cell types (`status` dot-pills, `progress` bars, formatted `number`), left-pinned columns, sticky footer aggregations (`sum`/`avg`/`min`/`max`/`count`), integrated `quickFilter` bar, selection-gated `rowActions`, inline editing, and **live embedded Perspective View row expansion** |
| **Stat Card** | `forge.ui.stat-card` | Custom React + `lucide-react` | Tinted KPI summary card (`default`/`info`/`success`/`warning`/`danger`) with tabular-nums value, unit, trend delta pill, multi-source icon (Lucide, Ignition Perspective `library/name`, or URL), inline SVG sparkline, and `onClick` drill-through |
| **Segmented Control** | `forge.ui.segmented` | Custom React + `lucide-react` | Accessible `tablist` pill selector with optional item counts, icons, full keyboard arrow navigation, `sm`/`md`/`touch` sizing, and `fullWidth` layout |
| **Asset Breadcrumb** | `forge.ui.breadcrumb` | Custom React + `lucide-react` | ISA-95 plant-floor hierarchy trail (`Plant → Area → Zone/Unit`) with sibling switcher dropdown on separators and ISA-18.2 shape+number alarm badges |
| **User Profile** | `forge.ui.user-profile` | Custom React + `lucide-react` | Ignition-centric operator card, header chip, or avatar trigger opening a popover or slide-over drawer—binds directly to `session.props.auth.user`, showing Auth/IdP status, shift/station/badge metadata, Ignition Roles, collapsible Security Levels, live `session.props.theme` switcher, collapsible Session & Gateway diagnostics (with one-click Session ID copy), custom actions, optional embedded Perspective View slot, and Sign In / Switch User / Sign Out actions |
| **Gantt Chart** | `forge.ui.gantt` | Custom React + `date-fns` | Resource-occupancy timeline (tanks, lines, CIP crews), hour/day/week scale switching, progress fills, status styling, click/range events |
| **Flow Diagram** | `forge.ui.flow-diagram` | `@xyflow/react` + `elkjs` | Interactive nodes/edges, ELK auto-layout, **live embedded Perspective View nodes** (`type: "perspectiveView"`), LOD placeholders, `props` & `local` modes |
| **Zoom & Pan** | `forge.ui.zoom-pan` | Native CSS 3D + Pointer Events | Hardware-accelerated pan/zoom container wrapping any Perspective View with fit/reset toolbar |
| **Calendar** | `forge.ui.calendar` | `react-big-calendar` + `rrule` | Month/week/day/agenda, drag & resize, resource lanes, bounded RRULE + EXDATE expansion |
| **ECharts 6** | `forge.ui.echarts` | Apache `echarts` v6 | Canvas/SVG rendering, `theme: "auto"` Perspective sync, flat event payloads, ResizeObserver |
| **Map** | `forge.ui.map` | `maplibre-gl` | WebGL 2D/3D map, GeoJSON layers, interactive markers with **embedded Perspective View popups** |

### HMI Primitives (palette category **Forge HMI**)

| Component | Type ID | Library | Highlights |
|---|---|---|---|
| **Device Tile** | `forge.ui.device-tile` | Custom React | Symbol, chips, alarm mark and readout in one drawing that scales to its box. The tile stays in the centre of the box whatever its live values, so pipes drawn to it stay connected. `readout` goes `below`, `above`, `left`, `right` or `none`, and `variant: "line"` drops the tile surface. `interactive` adds `onClick`, by mouse or keyboard |
| **Device Symbol** | `forge.ui.device-symbol` | Custom React | 42 symbols for process and bulk or grain handling equipment, 24 of them with a state. [Full list](docs/theming-and-styles.md#f-symbols). Quarter-turn `rotation` and `mirror` on [every symbol](docs/theming-and-styles.md#orientation). A state it cannot read shows as unknown, never as stopped |
| **Status Chip** | `forge.ui.status-chip` | Custom React | Command source (`program`, `operator`, `maintenance`, `override`, `hand`), mode (`auto`, `manual`, `cascade`) and condition (`interlocked`, `bypassed`, `forced`, `outOfService`, `faulted`), as a `short` tag or a `long` pill |
| **Alarm Mark** | `forge.ui.alarm-mark` | Custom React | Shape, number and colour for each priority, with `unackActive`, `ackActive`, `unackCleared`, `shelved` and `suppressed` states and an optional note. A priority it cannot read shows as `?`, never as nothing |
| **Value Readout** | `forge.ui.value-readout` | Custom React | Label, value and unit, with `good`, `bad`, `stale` and `uncertain` quality, and a fill in the alarm colour for a limit |
| **Status Indicator** | `forge.ui.status-indicator` | Custom React | Small state dot that differs by shape, not only by colour, with a label |
| **Instrument Bubble** | `forge.ui.instrument-bubble` | Custom React | Instrument circle with letters and number, with the shared-display square as an option. `interactive` adds `onClick` |

### shadcn / Radix Overlays, Menus, Containers & Inputs (Zero-Preflight)

| Component | Type ID | Library | Highlights |
|---|---|---|---|
| **Side Nav** | `forge.ui.side-nav` | Custom React + `lucide-react` | Dual-mode navigation: **`sections`** (sticky collapsible headers in `localStorage`, `Ctrl+K` quick-search modal, 58px icon rail with flyout, badges, disabled rows, footer actions) and **`drilldown`** (ISA-95 Plant → Area → 2-Column Unit Grid → EM → CM hierarchy, ISA-18.2 shape+number alarm summary & prefix rollups, stacked parent breadcrumbs, `motion: "none"` ISA-101 mode). Includes optional **`envSwitcher`** pill (`Staging`/`Production` with `onEnvChange`), pinned **`user`** avatar footer chip (`onUserClick`), configurable **icons** (Lucide, Ignition Perspective `material/*` paths, image/SVG URLs, `iconStyle`), **brand logo**, `activeStyle`, `surface`, per-slot `classNames`, and `--hmi-*` theme cascade |
| **Command Palette** | `forge.ui.command-palette` | `cmdk` + `@radix-ui/react-dialog` | Keyboard-first `⌘K`/`Ctrl+K` quick jumper for Views, equipment faceplates, and operator actions |
| **Toaster** | `forge.ui.toaster` | `sonner` | Non-blocking stacked operator toast notifications (`default`/`success`/`info`/`warning`/`error`), triggerable via props or Python `notify()` |
| **Sheet** | `forge.ui.sheet` | `@radix-ui/react-dialog` | Slide-over drawer (left/right/top/bottom) mounting any **live embedded Perspective View** with parameters |
| **Split Pane** | `forge.ui.split-pane` | `react-resizable-panels` v4 | Draggable horizontal/vertical multi-panel workspace mounting **live embedded Perspective Views** with optional `localStorage` layout persistence |
| **Combobox** | `forge.ui.combobox` | Custom React | Searchable single/multi-select with grouped options, removable tag pills, and optional creatable entries |
| **Dropdown Menu** | `forge.ui.dropdown-menu` | `@radix-ui/react-dropdown-menu` | Grouped operator action menus with keyboard navigation, shortcut hints, and destructive action styling |
| **Context Menu** | `forge.ui.context-menu` | `@radix-ui/react-context-menu` | Right-click action menu wrapping any **live embedded Perspective View** with grouped operator actions |
| **Popover** | `forge.ui.popover` | `@radix-ui/react-popover` | Anchored floating popover mounting any **live embedded Perspective View** with parameters & close header |
| **Alert Dialog** | `forge.ui.alert-dialog` | `@radix-ui/react-alert-dialog` | Focus-trapped confirmation dialog for critical plant actions with optional **type-to-confirm phrase interlock** (`requirePhrase`) |
| **Tabs** | `forge.ui.tabs` | `@radix-ui/react-tabs` | Accessible `pills` or `underline` tabs (horizontal/vertical) mounting a **live embedded Perspective View** per tab with optional badges |
| **Accordion** | `forge.ui.accordion` | `@radix-ui/react-accordion` | Collapsible SOP/phase sections with status badges, text content, and optional **live embedded Perspective Views** |
| **DateTime Range Picker** | `forge.ui.datetime-range-picker` | React + `date-fns` | Dual calendar, time pickers, customizable shift/batch presets, UTC epoch ms output |
| **Cascader** | `forge.ui.cascader` | Custom React | Compact hierarchical picker (Site → Area → Line → Asset) with search & multi-select |

### Authoring & Plant Ops Tools

| Component | Type ID | Library | Highlights |
|---|---|---|---|
| **Code Editor** | `forge.ui.code-editor` | CodeMirror 6 | JSON, Python, SQL, and JavaScript syntax highlighting, live JSON validation badge, one-click Format & Copy, Perspective light/dark sync |
| **Rich Text Editor** | `forge.ui.rich-text-editor` | TipTap (ProseMirror) | Toolbar (bold/italic/underline/headings/lists/checklists/tables/code/undo), bidirectional HTML, character limits |
| **File Dropzone** | `forge.ui.file-dropzone` | Native HTML5 Drag & Drop | Multi-file dropzone with extension/size validation, image thumbnails, and `base64` / `text` / `metadata` payloads into Perspective events |

---

## Ignition Themes, Style Classes & `stylesheet.css`

All 36 components and all `fg-*` utilities are built to plug directly into Ignition Perspective's native styling architecture with **zero CSS reset (no Tailwind Preflight)**—full details in [docs/theming-and-styles.md](docs/theming-and-styles.md):

- **Ignition Themes (`light`, `dark`, `light-cool`, `dark-warm`, or custom Gateway themes):** Every `--forge-*` token and `.psc-fg-*` utility maps directly onto Perspective's native CSS variables (`--containerRoot`, `--neutral-10..90`, `--border`, `--callToAction`, `--info`, `--qual-good`, `--warning`, `--error`, `--font-family`) plus `color-mix()` tints—so toggling `session.props.theme` flips all 36 components, badges, alerts, and cards seamlessly in both light and dark modes. `forge.ui.side-nav`, `forge.ui.breadcrumb`, and `forge.ui.user-profile` also cascade from ISA-101 `--hmi-*` custom properties when present. Canvas/editor components (**ECharts 6**, **CodeMirror 6**) follow the Ignition theme when `theme: "auto"`, including a theme change during a session.
- **Designer Style Classes & Inline `props.style`:** Every Forge component applies Perspective's `emit(...)` to its root element, so built-in Designer Style Classes (`Styles/`), inline `props.style`, and `fg-*` utility classes mix freely (e.g. `style.classes: "Plant/HeaderPanel fg-p-4 fg-gap-3"`). Native `.ia_*` components are never modified.
- **Perspective Advanced Stylesheet (`stylesheet.css`):** Because `stylesheet.css` loads *after* module CSS in the cascade, you can globally re-skin all 36 components in a few lines by overriding `--forge-*` tokens on `:root` or `[data-theme="dark"]`:
  ```css
  :root {
    --forge-radius: 4px;
    --forge-accent: #0ea5e9;
  }
  ```

## Zero-Preflight Utility CSS (`fg-*`), Tailwind v4 & SCSS

Forge styles never emit a global CSS reset (no Tailwind Preflight), so native Ignition Perspective components are never disrupted. You have **three zero-preflight paths**:

### 1. Out of the Box (Built Into the `.modl` — Zero Build Step)
The module automatically serves `/res/forge-ui/forge-ui-utilities.css` (deduplicated once per session) targeting **both `.psc-fg-*` (Perspective's automatic `style.classes` prefix) and `.fg-*`**. Drop classes straight into any native Perspective component's `style.classes`:
- **Layout & Spacing:** `fg-flex`, `fg-flex-col`, `fg-grid-cols-3`, `fg-items-center`, `fg-justify-between`, `fg-gap-1..6`, `fg-p-0..6`, `fg-px-2..4`, `fg-py-1..3`
- **shadcn Kit for Native Perspective Components:** `fg-card`, `fg-card-hover`, `fg-badge`, `fg-badge-primary/success/warning/danger`, `fg-btn`, `fg-btn-primary/destructive/ghost`, `fg-alert`, `fg-alert-info/success/warning/danger`, `fg-divider`, `fg-skeleton`
- **HMI Cards & Palettes:** `fg-hmi-card`, `fg-hmi-card-raised`, `fg-hmi-card-alarm-p1..p4` (used together with one of the two cards), `fg-hmi-colour-safe`, `fg-hmi-high-contrast`
- **Typography:** `fg-text-xs..2xl`, `fg-font-medium/semibold/bold/mono`, `fg-tabular-nums`, `fg-uppercase`, `fg-text-muted/accent/success/warning/danger`

To also use `fg-*` classes on Views that contain *zero* Forge components, add one line to your project's `stylesheet.css`:
```css
@import url("/res/forge-ui/forge-ui-utilities.css");
```

### 2. Purged Zero-Dependency Scanner (`tools/perspective-css-gen.mjs`)
```sh
# Emit ONLY the fg-* classes referenced in your project's view.json files
node tools/perspective-css-gen.mjs \
  /path/to/project/com.inductiveautomation.perspective/views \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css

# Or emit the full zero-preflight utility stylesheet offline
node tools/perspective-css-gen.mjs --full \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css
```

### 3. Full Tailwind CSS v4 (Zero-Preflight `prefix(fg)`) or Dart Sass / SCSS
Ready-to-use starters live in [tools/perspective-tailwind-scss/](tools/perspective-tailwind-scss/README.md). Compile Tailwind v4 or SCSS and rewrite selectors for Perspective's `.psc-` prefix:
```sh
# Tailwind CSS v4 (zero-preflight) -> Perspective stylesheet.css
npx @tailwindcss/cli -i tools/perspective-tailwind-scss/forge-tailwind.css -o /tmp/tw.css --minify
node tools/perspective-css-gen.mjs --rewrite-psc /tmp/tw.css \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css

# Dart Sass / SCSS -> Perspective stylesheet.css
npx sass tools/perspective-tailwind-scss/forge-theme.scss /tmp/theme.css --no-source-map
node tools/perspective-css-gen.mjs --rewrite-psc /tmp/theme.css \
  /path/to/project/com.inductiveautomation.perspective/stylesheet/stylesheet.css
```

---

## Perspective Python Scripting API

Every component registers a dedicated Gateway delegate with idiomatic, typed Python methods—no raw JavaScript strings required for day-to-day Ignition scripting, and getters query live browser state:

```python
# Side Nav (Sections Rail & ISA-95 Drilldown)
self.getSibling("PlantSideNav").toggleCollapse()
self.getSibling("Isa95DrilldownNav").drillTo("SITE01/AREA1/TK_101")

# SFC Monitor & Data Grid
self.getSibling("BatchSfc").focusStep("s-heat", duration=300)
csv_text = self.getSibling("EquipmentGrid").exportCsv()

# shadcn Overlays, Menus & Containers
self.getSibling("OperatorToaster").notify(title="Batch B-041 Started", variant="success")
self.getSibling("EquipmentDrawer").open(viewPath="Cards/EquipmentCard", viewParams={"name": "TK-101"})
self.getSibling("QuickUnitPopover").open(viewPath="Cards/EquipmentCard", title="TK-101")
self.getSibling("AbortConfirmDialog").open(title="Abort Batch?", requirePhrase="ABORT")
self.getSibling("UnitTabs").setActiveTab("exchanger")
self.getSibling("BatchPhaseAccordion").expandAll()
self.getSibling("EquipmentMenu").open()

# Flow Diagram, ECharts 6 & MapLibre GL
self.getSibling("ProcessFlow").runAutoLayout(algorithm="layered", direction="RIGHT")
png_data_url = self.getSibling("ProcessChart").getDataURL(type="png", pixelRatio=2)
self.getSibling("CampusMap").flyTo(lng=-98.5795, lat=39.8283, zoom=14, pitch=45)
```

| Component | Typed `@ScriptCallable` Methods |
|---|---|
| **Side Nav** | `collapse()`, `expand()`, `toggleCollapse()`, `isCollapsed()`, `openSearch()`, `closeSearch()`, `focusFirst()`, `setActive(target, path)`, `drillTo(path)`, `drillUp()`, `drillRoot()`, `expandSection(sectionId)`, `collapseSection(sectionId)`, `getState()` |
| **SFC Monitor** | `fitView()`, `runAutoLayout()`, `focusStep(stepId, duration)`, `selectStep(stepId)`, `getSelectedStep()` |
| **Data Grid** | `getSelectedRows()`, `clearSelection()`, `exportCsv()`, `exportExcel()`, `exportPdf()`, `setGlobalFilter(query)`, `setColumnFilter(colId, filter)`, `clearFilters()`, `setQuickFilter(value)`, `expandRow(rowId, expanded)`, `scrollToRow(index)` |
| **Stat Card** | `getValue()` |
| **Segmented Control** | `getValue()`, `setValue(value)` |
| **Asset Breadcrumb** | `getCurrent()`, `setItems(items)` |
| **User Profile** | `open()`, `close()`, `toggle()`, `isOpen()`, `getUser()` |
| **Gantt Chart** | `setScale(scale)`, `scrollToTime(timestampMs)`, `getVisibleTasks()` |
| **Command Palette** | `open()`, `close()`, `toggle()`, `isOpen()` |
| **Toaster** | `notify(title, description, variant, durationMs, id)`, `dismiss(id)` |
| **Sheet** | `open(viewPath, viewParams, title)`, `close()`, `isOpen()` |
| **Split Pane** | `getSizes()`, `setSizes(sizes)` |
| **Combobox** | `open()`, `close()`, `clear()`, `getValue()` |
| **Dropdown Menu** | `open()`, `close()`, `isOpen()` |
| **Context Menu** | `getLastAction()` |
| **Popover** | `open(viewPath, viewParams, title)`, `close()`, `toggle()`, `isOpen()` |
| **Alert Dialog** | `open(title, description, confirmLabel, variant, requirePhrase)`, `close()`, `isOpen()` |
| **Tabs** | `setActiveTab(id)`, `getActiveTab()` |
| **Accordion** | `setOpenIds(ids)`, `getOpenIds()`, `expandAll()`, `collapseAll()` |
| **Code Editor** | `getValue()`, `setValue(value)`, `format()` |
| **File Dropzone** | `clear()`, `getFiles()` |
| **Flow Diagram** | `fitView(padding, duration)`, `runAutoLayout(algorithm, direction, nodeSpacing, layerSpacing)`, `loadGraph(nodes, edges, fitView, duration)`, `addNodes(nodes)`, `addEdges(edges)`, `clearGraph()`, `getNodes()`, `getEdges()`, `getViewport()`, `setViewport(x, y, zoom, duration)` |
| **Zoom & Pan** | `zoomIn()`, `zoomOut()`, `reset()`, `fitView()`, `getViewport()`, `setViewport(x, y, zoom)` |
| **ECharts 6** | `setOption(option, notMerge, lazyUpdate)`, `getOption()`, `getDataURL(type, pixelRatio, backgroundColor)`, `resize()` |
| **Map** | `flyTo(lng, lat, zoom, pitch, bearing, duration)`, `fitBounds(west, south, east, north, padding, duration)`, `getCamera()` |
| **Calendar** | `navigate(dateMs)`, `setView(view)`, `getVisibleWindow()` |
| **Rich Text Editor** | `getHTML()`, `getText()`, `setContent(html)`, `clear()` |
| **DateTime Range Picker** | `open()`, `close()`, `setRange(startMs, endMs)`, `getRange()` |
| **Cascader** | `open()`, `close()`, `clear()`, `getValue()` |

<details>
<summary>Advanced: Raw JavaScript escape hatch (<code>runJavaScriptAsync</code> / <code>runJavaScriptBlocking</code>)</summary>

For library-specific calls not covered by the typed methods above, every component also inherits an async/blocking browser escape hatch with serialized return values back to Python:

```python
self.getSibling("ProcessChart").runJavaScriptAsync(
    "return ctx.chart.getWidth();",
    args={},
    callback=lambda w: system.perspective.print("Chart width: %s" % w),
)
```

</details>

## Build & Verify

```sh
# 1. Web typecheck + unit tests (267 Vitest specs)
cd web && npm install --legacy-peer-deps && npm run typecheck && npm test

# 2. Kotlin tests + Ignition 8.3 .modl + importable showcase project zip
cd .. && ./gradlew test zipModule && make showcase-zip

# 3. Live Ignition 8.3 Docker gateway + Playwright E2E showcase (all 36 components + fg-* CSS)
make e2e
```

## License

MIT — see [LICENSE](LICENSE).
