# HMI primitives for Forge UI Kit: design

Date: 2026-12-15 · Status: approved 2026-12-15 · Target release: 0.7.0

Items marked **(call)** were decided by the author of this document, not by the owner. They are open to correction.

## Intent

Give people who build process screens in Perspective a very good set of visual primitives: device symbols, status chips, alarm marks, and the device tile that combines them. Today each project redraws these as views, and they drift apart.

The kit supplies how a thing looks. The view decides where it goes, what drives it, and what happens on a click.

## Goals

1. A device's state, command source, conditions and alarm can be read at a glance, and none of them depends on colour alone.
2. The same alarm looks the same on a tile, on its own, and in the existing Side Nav and Breadcrumb.
3. A project can apply its own colours without touching the components.
4. A symbol never moves or changes size because its live data changed, so lines drawn to it in a view stay connected.

## Non-goals

- Pipes, line ends, drains, off-page connectors, tanks with live levels, trends, faceplates and whole screens. These stay in views.
- Tag bindings, tag paths, UDTs, or knowledge of any PLC library.
- Commands or writes of any kind.
- User-supplied symbol drawings.

## Anti-goal

Anything that reveals how a particular plant runs or is controlled. No company, site, PLC-library or process-specific names may appear in code, props, defaults, docs, showcase data or commit messages. Showcase tags are generic (`P-101`, `XV-201`).

## Approaches

| | Approach | Trade-off |
|---|---|---|
| O1 | A new, separate module | Own name and release cycle, but needs its own front-end build, palette and test gateway, and one more module to approve and install |
| **O2** | **A new component group in Forge UI Kit (picked by the owner)** | Build, palette, theming, showcase and gateway tests already exist. Ships publicly under MIT, which is fine because these are generic visual assets |
| O3 | An icon library only | Perspective icons are single-colour, so they cannot show fill state, alarm borders or chips. Not viable |

## What gets added

Seven components in a new Designer palette category, **Forge HMI (call)**, and one set of utility classes. Every component follows the existing pattern (spec in `ForgeComponents.kt`, `props.json` schema, palette icon, per-component bundle, `emit(...)` on the root, `style` prop).

| Component | Type ID | Props (besides `style`) |
|---|---|---|
| Device Tile | `forge.ui.device-tile` | `symbol`, `state`, `rotation` (0, 90, 180, 270), `mirror`, `variant` (`tile`, `line`), `chips` (array of chip kinds), `alarm` `{priority, state}`, `tag`, `value`, `unit`, `quality`, `readout` (`below`, `above`, `left`, `right`, `none`), `interactive`, `selected` |
| Device Symbol | `forge.ui.device-symbol` | `symbol`, `state`, `rotation`, `mirror` |
| Status Chip | `forge.ui.status-chip` | `kind`, `format` (`short`, `long`), `label` (replaces the built-in text, for translation), `priority` (faulted only) |
| Alarm Mark | `forge.ui.alarm-mark` | `priority`, `state`, `note` (text beside the mark, such as time left on a shelve) |
| Value Readout | `forge.ui.value-readout` | `label`, `value`, `unit`, `quality`, `limitPriority` |
| Status Indicator | `forge.ui.status-indicator` | `state`, `label` |
| Instrument Bubble | `forge.ui.instrument-bubble` | `letters`, `number`, `sharedDisplay`, `interactive`, `selected` |

**Cards** are utility classes, not a component **(call)**: `fg-hmi-card`, `fg-hmi-card-raised` and `fg-hmi-card-alarm-p1` to `-p4`. A Perspective builder needs to put their own content in a card, and a class on a native container does that.

Device Tile and Instrument Bubble fire `onClick` when `interactive` is true, by mouse, Enter or Space. The payload is the component's own identity (`symbol`, `tag`, `state`, or `letters`, `number`). `selected` draws a solid ring, for a view that has a popup open on that device. No component has scripting methods beyond the inherited base delegate.

## Visual rules

### Device state

| `state` | Fill |
|---|---|
| `running`, `open` | Dark fill |
| `stopped`, `closed` | Paper fill, outline only |
| `transitioning` | Mid-grey fill |
| `outOfService` | Diagonal hatch, dashed outline |
| `unknown` | No fill, dotted outline, `?` at the bottom-right of the symbol **(call)** |

The outline is always the text colour. Equipment marked *static* in the appendix has one neutral fill and ignores `state`. Faulted is not a fill: it is the `faulted` chip plus an alarm.

Any value a component does not recognise, including null, draws as `unknown`. It must never fall back to `stopped`, and must never blank or throw. An unrecognised `symbol` draws an empty outlined square with `?`. An unrecognised chip kind is skipped.

### Chips

One rule: **an outline means normal automatic control; a filled chip means something has taken over or is blocking (call).** The reserved colour marks conditions where the normal protections or values are not in force, plus maintenance. Short text has at most three letters, so that three chips fit on a tile, and no two are one letter apart.

| Group | `kind` | Short | Long | Look |
|---|---|---|---|---|
| Command source | `program` | PRG | PROGRAM | Outline |
| | `operator` | OP | OPERATOR | Filled |
| | `maintenance` | MNT | MAINTENANCE | Reserved colour: left band and text |
| | `override` | OVR | OVERRIDE | Filled |
| | `hand` | HND | HAND | Filled |
| Mode | `auto` | A | AUTO | Outline |
| | `manual` | M | MANUAL | Filled |
| | `cascade` | C | CASCADE | Outline |
| Condition | `interlocked` | ILK | INTERLOCKED | Filled |
| | `bypassed` | BYP | BYPASSED | Reserved colour: filled |
| | `forced` | FRC | FORCED | Reserved colour: outline and text |
| | `outOfService` | OOS | OUT OF SERVICE | Dashed outline |
| | `faulted` | FLT | FAULTED | Border in the alarm priority colour, normal text |

Command source and mode are separate groups and can appear together. `short` is a small rectangle for tiles, `long` is a pill for headers. Tiles always use `short`. Maintenance has its own colour variable so it can be changed alone.

### Alarm marks

- Shape, number and colour per priority, as the kit's existing mark: P1 triangle, P2 diamond, P3 circle, P4 square, diagnostic square with `D`. `priority` takes the same names Side Nav's `named` scale does (`p1` to `p4`, `critical`, `high`, `medium`, `low`, `diagnostic` and its short forms), through the same parser. Empty or null means no alarm.
- Bare numbers are not accepted as priorities, for the reason Side Nav documents: Ignition numbers them the other way round. Any other non-empty value, numbers included, draws an **unknown-priority mark (call)**: a `?` in a square, in the text colour, with a matching border on a tile. An alarm is never hidden because its priority could not be read.
- `state`: `unackActive` blinks; `ackActive` is steady; `unackCleared` is an outline that blinks; `shelved` and `suppressed` are grey with dark text. An unrecognised state with a valid priority draws as `unackActive` **(call)**, so a bad binding cannot hide an alarm.
- Under `prefers-reduced-motion`, the blinking states stop blinking and gain an outer ring, so unacknowledged still reads **(call)**.
- Nothing else in these components moves.

### Device Tile

```
   ┌───────────┐◆2   alarm mark on the top-right corner
   │   ▶─◀     │     symbol at 70% of the tile edge
   │           │
[OP][ILK]──────┘     chips from the bottom-left corner, centred when wider than the tile
    XV-201           readout: tag over value
     Open
```

- **Scaling (call):** the drawing scales to fit the component box, keeping its proportions, and **the centre of the tile is always the centre of the box**. There is no `size` prop: the box sets the size. Space is reserved equally on opposite sides to keep that true, and the empty margin ignores the mouse, so boxes may overlap pipes and neighbours. The docs list the box sizes that give 40, 48 (default), 56 and 64 px tiles.
- An active alarm (`unackActive`, `ackActive`) adds a border (3 px on a 48 px tile) in the priority colour, blinking only while unacknowledged. The other alarm states show the mark without the border.
- `line` draws the symbol without the tile surface, for crowded displays. Alarm frame, chips and readout still apply.
- Colour on the readout is limited to the quality rules below.
- **Stable geometry:** the drawing area and the symbol's position and scale depend only on configuration (the box, `variant`, `readout`), never on `state`, `chips`, `alarm`, `tag`, `value` or `quality`. Space for the mark, up to three chips and the readout is always reserved. With more than three chips, the two most important show, followed by `+n` **(call)**. Importance, highest first: bypassed, forced, faulted, interlocked, outOfService, maintenance, hand, override, operator, manual, cascade, program, auto. Chips that show keep the view's order, and the accessible label lists all of them. Long readout text is cut with an ellipsis and kept in full in the accessible label.

### Values

`quality`: `good` plain, `bad` struck through in a crossed box with a heavier border, so it also shows when there is no number, `stale` hatched, `uncertain` dotted border. `limitPriority` fills the Value Readout box with that priority's colour and uses the matching on-alarm text colour. Values show as given; rounding belongs to the binding. Null shows as an em dash.

### Status Indicator

Takes the device states plus `interlocked`. Filled circle, outline circle, half-filled circle, dashed circle, dotted circle for `unknown`, and filled square for `interlocked`.

## Colours

Components read the public `--hmi-*` variables the kit already supports, then fall back to Ignition theme variables, then to a literal. All of this lives in one shared stylesheet. No colour literal appears in a component.

| Role | Variable | Fallback |
|---|---|---|
| Text, outline, filled chip | `--hmi-graphic-text` | `--forge-text` |
| Secondary text | `--hmi-graphic-lineProcess` | `--neutral-70`, then `--forge-text-muted` |
| Tile and chip paper | `--hmi-surface-raised` | `--forge-surface-elevated` |
| Card paper | `--hmi-surface-panel` | `--forge-surface` |
| Thin border | `--hmi-border-subtle` | `--forge-border` |
| Running | `--hmi-device-running` | `--neutral-80`, `#3B3B39` |
| Stopped | `--hmi-device-stopped` | `--neutral-10`, `#FFFFFF` |
| Transitioning | `--hmi-device-transitioning` | `--neutral-50`, `#9A9A9A` |
| Out of service | `--hmi-device-outOfService` | `--neutral-40`, `#B0B0B0` |
| Static equipment | `--hmi-graphic-vesselFill` | `--neutral-30`, `#CFCFCF` |
| Alarm P1 / P2 / P3 / P4 / diagnostic | `--hmi-alarm-p1` to `-p4`, `--hmi-alarm-diagnostic` | `#D50000` / `#FF7A00` / `#FFD600` / `#B400B4` / `#5DA9E9`, light and dark |
| Text on an alarm colour | `--hmi-on-alarm-light` (P1, P4), `--hmi-on-alarm-dark` (P2, P3, diagnostic) | as `AlarmMark` today |
| Bypassed | `--hmi-badge-bypass` | `#B400B4` light, `#F590F5` dark |
| Forced, maintenance | `--hmi-badge-forced`, `--hmi-mode-maintenance` | the bypassed colour |
| Bad, stale, uncertain | `--hmi-quality-bad`, `-stale`, `-uncertain` | `--forge-text-muted` |

**Alarm colours no longer fall back to Ignition's `--error`, `--warning` and `--info` (owner's decision).** With the stock themes those fail the contrast rule (P3 and diagnostic in light, P1 in dark) and turn P3 brown. The corrected fallbacks apply everywhere `AlarmMark` is used, including Side Nav and Breadcrumb. Projects that set `--hmi-alarm-*` see no change.

Light and dark follow the Ignition theme. Use the existing `usePerspectiveThemeMode` helper where a fallback differs by mode.

Two opt-in palettes ship as utility classes that can go on any view or container: `fg-hmi-high-contrast` and `fg-hmi-colour-safe`. They work by setting `--hmi-*` in their scope, so Side Nav and Breadcrumb inside that scope change with them.

| Variable | `fg-hmi-colour-safe` | `fg-hmi-high-contrast` |
|---|---|---|
| `--hmi-alarm-p1` / `p2` / `p3` / `p4` | `#C05400` / `#E69F00` / `#F0E442` / `#0072B2` | unchanged |
| `--hmi-alarm-diagnostic` | `#56B4E9` | unchanged |
| `--hmi-badge-bypass` | `#0072B2` light, `#56B4E9` dark | `#B400B4` |
| `--hmi-graphic-text` / `lineProcess` | unchanged | `#000000` / `#1A1A1A` |
| `--hmi-surface-raised` / `panel` | unchanged | `#FFFFFF` / `#FFFFFF` |
| `--hmi-border-subtle` | unchanged | `#5A5A5A` |
| `--hmi-device-running` / `stopped` | unchanged | `#1A1A1A` / `#FFFFFF` |
| `--hmi-device-transitioning` / `outOfService` | unchanged | `#8C8C8C` / `#C8C8C8` |

The colour-safe P1 is a darker step of the usual `#D55E00`, which fails 4.5:1 with white text **(call)**.

High contrast is a light palette for bright surroundings, whatever the Ignition theme **(call)**. To hold under a dark theme it also sets `--hmi-badge-bypass` to `#B400B4` and the variables Side Nav and Breadcrumb read: `--hmi-chrome-bg` `#FFFFFF`, `--hmi-chrome-fg` `#000000`, `--hmi-surface-inset` `#EAEAEA`, `--hmi-border-panel` `#5A5A5A`.

## Constraints

- Side Nav and Breadcrumb must look exactly as they do now, except for the corrected alarm colours above and the reduced-motion ring. `AlarmMark` moves out of `side-nav/` to the shared folder, gains the new states, and both importers are updated. Its existing CSS class names stay, because projects may already target them in `stylesheet.css`.
- Stay inside the kit's rules: no CSS reset, no changes to native `.ia_*` components, React and Perspective client external, no new runtime dependency.
- Text in every chip, readout and mark has at least 4.5:1 contrast in light, dark, high-contrast and colour-safe.
- Hundreds of tiles on one view must stay usable: CSS-only blinking, and no per-component timers or polling.

## Verification

- Unit tests: every symbol, state, chip, alarm state and quality; unrecognised and null inputs; click and keyboard events; the accessible label; and a test that changing live props leaves the symbol's position and scale unchanged.
- The contrast rule above, checked by a test over the resolved palettes.
- Existing Side Nav and Breadcrumb tests pass unchanged apart from the import path.
- Kotlin tests updated from 29 to 36 components.
- A new showcase page, `/hmi`, showing every symbol in every state, every chip, every alarm state, and the tile in all four palettes. The gateway end-to-end test loads it with no console errors.
- The owner looks at the showcase page before release.

## Docs and release

README (component table, counts), `docs/theming-and-styles.md` (variables and the two palettes) and the module description are updated. The release notes call out the alarm colour change in Side Nav and Breadcrumb. Version becomes 0.7.0. Publishing the release is a separate step that the owner approves.

## Left to the builder

File layout, how drawing code is shared between components, exact margins and text sizes inside the tile, default component sizes, palette icon artwork, and how the showcase page is arranged.

## Appendix: symbol drawings

24 × 24 grid, outline stroke 1.5 px at any size with round joins and caps, fill rule even-odd. These are original drawings, released under this repo's MIT licence. Rotation is about the centre (12, 12). `mirror` swaps left and right first. The pump's feet, `M8.5 17.5L6.5 21.5H17.5L15.5 17.5`, and the motor's letter, `M9 14.75V9.25L12 12.6L15 9.25V14.75`, are drawn under the rest and neither turn nor mirror.

| Symbol | Kind | Fill path | Outline path |
|---|---|---|---|
| `pump` | device | `M18.5 12A6.5 6.5 0 1 1 14.5 6V2.5H18.5Z M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z` | `M18.5 12A6.5 6.5 0 1 1 14.5 6V2.5H18.5Z M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z M13 2.5H20` |
| `motor` | device | `M4.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z` | `M4.5 12a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z` |
| `valve` | device | `M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z` | `M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z M12 12V5.5 M8.5 5.5H15.5` |
| `controlValve` | device | `M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z` | `M3 7.5L12 12L3 16.5Z M21 7.5L12 12L21 16.5Z M12 12V7.5 M8 7.5A4 4 0 0 1 16 7.5Z` |
| `rotaryValve` | device | `M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z` | `M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z M12 6V18 M6 12H18 M8 3H16 M8 21H16 M9.5 3V6.5 M14.5 3V6.5 M9.5 21V17.5 M14.5 21V17.5` |
| `agitator` | device | `M9 2.5H15V7.5H9Z M6.5 18Q12 15 17.5 18Q12 21 6.5 18Z` | `M9 2.5H15V7.5H9Z M12 7.5V18 M6.5 18Q12 15 17.5 18Q12 21 6.5 18Z` |
| `conveyor` | device | `M5 9.5H19A3.5 3.5 0 0 1 19 16.5H5A3.5 3.5 0 0 1 5 9.5Z M3.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M17.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z` | `M5 9.5H19A3.5 3.5 0 0 1 19 16.5H5A3.5 3.5 0 0 1 5 9.5Z M3.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M17.5 13a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z` |
| `hammerMill` | device | `M4 6H20V20.5H4Z M6.4 13.2a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0 -11.2 0Z` | `M4 6H20V20.5H4Z M7 1.8H17L14.5 6H9.5Z M12 13.2L14.76 15.96 M12 13.2L9.24 15.96 M12 13.2L9.24 10.44 M12 13.2L14.76 10.44 M15.61 15.11L13.91 16.81 M10.09 16.81L8.39 15.11 M8.39 11.29L10.09 9.59 M13.91 9.59L15.61 11.29 M12 20.5V22.5` |
| `reliefValve` | static | `M8 22H16L12 14Z M21 10V18L12 14Z` | `M8 22H16L12 14Z M21 10V18L12 14Z M12 14V11.5 L9 10.5 L15 8.5 L9 6.5 L15 4.5 L12 3.5 V2` |
| `agitatedVessel` | static | `M6 4H18V15Q12 21 6 15Z` | `M6 4H18V15Q12 21 6 15Z M4 6V15.5Q12 23.5 20 15.5V6 M12 1.5V14 M9.5 14H14.5` |
| `column` | static | `M9 2H15V22H9Z` | `M9 2H15V22H9Z M9 6H15 M9 10H15 M9 14H15 M9 18H15` |
| `condenser` | static | `M5 8.5H19A3.5 3.5 0 0 1 19 15.5H5A3.5 3.5 0 0 1 5 8.5Z` | `M5 8.5H19A3.5 3.5 0 0 1 19 15.5H5A3.5 3.5 0 0 1 5 8.5Z M6 11H18 M6 13H18 M8 8.5V5.5 M16 15.5V18.5` |
| `scale` | static | `M3.5 18.5H20.5V20.5H3.5Z` | `M3.5 18.5H20.5V20.5H3.5Z M7 18.5V14H17V18.5 M12 14V6 M6 6H18 M6 6L4 11H8Z M18 6L16 11H20Z` |
| `silo` | static | `M6 2.5H18V14.5L12 21.5L6 14.5Z` | `M6 2.5H18V14.5L12 21.5L6 14.5Z` |
| `fan` | device | `M4 13.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z M7 13.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z` | `M4 13.5a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z M11 6.5H20.5V11.5H17.7 M11 13.5V10 M11 13.5L14 15.3 M11 13.5L8 15.3` |
| `compressor` | device | `M4 4.5L20 8.5V15.5L4 19.5Z` | `M4 4.5L20 8.5V15.5L4 19.5Z M1.5 12H4 M20 12H22.5` |
| `heater` | device | `M3 6H21V18H3Z M6 9H18V15H6Z` | `M3 6H21V18H3Z M6.5 12L8.5 10L11 14L13.5 10L15.8 14L17.5 12` |
| `ballValve` | device | `M3 7.5L9.32 10.66A3 3 0 0 0 9.32 13.34L3 16.5Z M21 7.5L14.68 10.66A3 3 0 0 1 14.68 13.34L21 16.5Z` | `M3 7.5L9.32 10.66A3 3 0 0 0 9.32 13.34L3 16.5Z M21 7.5L14.68 10.66A3 3 0 0 1 14.68 13.34L21 16.5Z M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z` |
| `butterflyValve` | device | `M5 17.5Q7.5 8.5 19 6.5Q16.5 15.5 5 17.5Z` | `M5 17.5Q7.5 8.5 19 6.5Q16.5 15.5 5 17.5Z M4 5V19 M20 5V19` |
| `threeWayValve` | device | `M3 6.5L12 11L3 15.5Z M21 6.5L12 11L21 15.5Z M7.5 20L12 11L16.5 20Z` | `M3 6.5L12 11L3 15.5Z M21 6.5L12 11L21 15.5Z M7.5 20L12 11L16.5 20Z M12 11V4 M8.5 4H15.5` |
| `bucketElevator` | device | `M6.5 7A5.5 5.5 0 0 1 17.5 7V17A5.5 5.5 0 0 1 6.5 17Z M10 7.5H14V16.5H10Z` | `M6.5 7A5.5 5.5 0 0 1 17.5 7V17A5.5 5.5 0 0 1 6.5 17Z M10 7.5H14V16.5H10Z M17.5 6L22 9 M2 14L6.5 17` |
| `screwConveyor` | device | `M3 16L6 8L9 16Z M9 16L12 8L15 16Z M15 16L18 8L21 16Z` | `M3 8H21V16H3Z M3 16L6 8L9 16L12 8L15 16L18 8L21 16 M1 12H3 M21 12H23` |
| `dragConveyor` | device | `M2.5 7.5H7.25V16.5H2.5Z M12 7.5H16.75V16.5H12Z` | `M2.5 7.5H21.5V16.5H2.5Z M7.25 7.5V16.5 M12 7.5V16.5 M16.75 7.5V16.5` |
| `slideGate` | device | `M4 9.5H18V14.5H4Z` | `M4 9.5H18V14.5H4Z M7 2.5V9.5 M15 2.5V9.5 M7 14.5V21.5 M15 14.5V21.5 M18 12H22 M22 9.5V14.5` |
| `diverter` | device | `M9 3H15V8L21 19H15.5L12 12.5L8.5 19H3L9 8Z` | `M9 3H15V8L21 19H15.5L12 12.5L8.5 19H3L9 8Z` |
| `distributor` | device | `M9 5H15L18 10.5H6Z` | `M9 5H15L18 10.5H6Z M12 1.5V5 M7 10.5L3 21 M10.3 10.5L9 21 M13.7 10.5L15 21 M17 10.5L21 21` |
| `dryer` | device | `M5 7L12 2L19 7V21.5H5Z M8 9H16V19H8Z` | `M5 7L12 2L19 7V21.5H5Z M10.3 17.5Q8.6 15.7 10.3 14T10.3 10.5 M13.7 17.5Q12 15.7 13.7 14T13.7 10.5` |
| `screener` | device | `M3 9L21 12.5V14L14 20.5H10L3 14Z` | `M3 4H21V14L14 20.5H10L3 14Z M3 9L21 12.5 M6 6.5H8 M11 7.5H13 M16 8.5H18` |
| `rollerMill` | device | `M4.6 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z M12.8 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z` | `M4.6 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z M12.8 13a3.3 3.3 0 1 0 6.6 0a3.3 3.3 0 1 0 -6.6 0Z M3 8H21V18H3Z M6 2.5H18L14.5 8H9.5Z M12 18V21.5` |
| `dustCollector` | device | `M4.5 3H19.5V14L14 21.5H10L4.5 14Z M6.3 5.5H8.9V12.5H6.3Z M10.7 5.5H13.3V12.5H10.7Z M15.1 5.5H17.7V12.5H15.1Z` | `M4.5 3H19.5V14L14 21.5H10L4.5 14Z M7.6 6V12 M12 6V12 M16.4 6V12` |
| `checkValve` | static | `M4 6.5V17.5L20 6.5Z` | `M4 6.5V17.5L20 6.5V17.5` |
| `tank` | static | `M5 7Q12 1.5 19 7V21H5Z` | `M5 7Q12 1.5 19 7V21H5Z M5 7H19` |
| `vessel` | static | `M7 7A5 5 0 0 1 17 7V17A5 5 0 0 1 7 17Z` | `M7 7A5 5 0 0 1 17 7V17A5 5 0 0 1 7 17Z M7 7H17 M7 17H17` |
| `heatExchanger` | static | `M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z` | `M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z M1.5 12H7L9.5 8L14.5 16L17 12H22.5` |
| `filter` | static | `M5 3.5H19V20.5H5Z` | `M5 3.5H19V20.5H5Z M12 5.5V7.5 M12 11V13 M12 16.5V18.5` |
| `cyclone` | static | `M7 5H17V12L13.5 21H10.5L7 12Z` | `M7 5H17V12L13.5 21H10.5L7 12Z M2.5 7H7 M12 1.5V9` |
| `grainBin` | static | `M3.5 9L12 3L20.5 9V21H3.5Z` | `M3.5 9L12 3L20.5 9V21H3.5Z M3.5 9H20.5 M3.5 13H20.5 M3.5 17H20.5` |
| `hopper` | static | `M3.5 5H20.5L14.5 17H9.5Z` | `M3.5 5H20.5L14.5 17H9.5Z M9.5 17V21 M14.5 17V21` |
| `receivingPit` | static | `M4 9H20L14.5 19H9.5Z` | `M4 9H20L14.5 19H9.5Z M1.5 9H4 M20 9H22.5 M6.5 6V9 M10.2 6V9 M13.8 6V9 M17.5 6V9` |
| `truckScale` | static | `M2 8H22V11H2Z` | `M2 8H22V11H2Z M6 11L4 16H8Z M18 11L16 16H20Z M2 16H22` |
| `truck` | static | `M1.5 6H14.5V15.5H1.5Z M14.5 9H19L22.5 12.5V15.5H14.5Z` | `M1.5 6H14.5V15.5H1.5Z M14.5 9H19L22.5 12.5V15.5H14.5Z M3.5 17.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z M16 17.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z` |
| `railcar` | static | `M2 5H22V12L18.5 16H13.5L12 14L10.5 16H5.5L2 12Z` | `M2 5H22V12L18.5 16H13.5L12 14L10.5 16H5.5L2 12Z M4.7 18.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z M15.7 18.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z M1.5 20.5H22.5` |
