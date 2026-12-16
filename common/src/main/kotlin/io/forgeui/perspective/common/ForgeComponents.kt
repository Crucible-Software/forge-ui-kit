package io.forgeui.perspective.common

import com.inductiveautomation.ignition.common.gson.JsonObject
import com.inductiveautomation.ignition.common.jsonschema.JsonSchema
import com.inductiveautomation.perspective.common.api.ComponentDescriptor
import com.inductiveautomation.perspective.common.api.ComponentDescriptorImpl
import com.inductiveautomation.perspective.common.api.ComponentEventDescriptor
import java.io.InputStream
import javax.imageio.ImageIO
import javax.swing.Icon
import javax.swing.ImageIcon

data class ForgeEventSpec(
    val name: String,
    val description: String,
    val schema: JsonSchema? = null,
)

data class ForgeComponentSpec(
    val id: String,
    val bundleKey: String,
    val name: String,
    val defaultMetaName: String,
    val description: String,
    val events: List<ForgeEventSpec>,
    val hasCss: Boolean = true,
    val paletteCategory: String = ForgeMeta.PALETTE_CATEGORY,
) {
    val schemaPath: String = "/schemas/components/$id/props.json"
    val iconPath: String = "/icons/$bundleKey.png"

    val schema: JsonSchema by lazy {
        loadSchema(schemaPath)
    }

    val icon: Icon? by lazy {
        loadIcon(iconPath)
    }

    val descriptor: ComponentDescriptor by lazy {
        val builder = ComponentDescriptorImpl.ComponentBuilder.newBuilder()
            .setPaletteCategory(paletteCategory)
            .setId(id)
            .setModuleId(ForgeMeta.MODULE_ID)
            .setSchema(schema)
            .setName(name)
            .setDefaultMetaName(defaultMetaName)
            .setResources(ForgeMeta.browserResources(bundleKey, hasCss))
            .addPaletteEntry("", name, description, null, JsonObject())

        icon?.let { builder.setIcon(it) }

        if (events.isNotEmpty()) {
            builder.setEvents(
                events.map { evt ->
                    ComponentEventDescriptor(evt.name, evt.description, evt.schema)
                },
            )
        }

        builder.build()
    }

    companion object {
        fun loadSchema(resourcePath: String): JsonSchema {
            val cl = ForgeComponentSpec::class.java.classLoader
            val stream: InputStream = requireNotNull(cl.getResourceAsStream(resourcePath.removePrefix("/"))) {
                "Missing JSON schema resource: $resourcePath"
            }
            val previous = Thread.currentThread().contextClassLoader
            return try {
                Thread.currentThread().contextClassLoader = cl
                stream.use { JsonSchema.parse(it) }
            } finally {
                Thread.currentThread().contextClassLoader = previous
            }
        }

        fun loadIcon(resourcePath: String): Icon? {
            val cl = ForgeComponentSpec::class.java.classLoader
            val stream = cl.getResourceAsStream(resourcePath.removePrefix("/")) ?: return null
            return stream.use { ImageIO.read(it)?.let(::ImageIcon) }
        }
    }
}

object ForgeComponents {
    // ===== v0.1 Core 8 =====
    val DATE_TIME_RANGE_PICKER = ForgeComponentSpec(
        id = "forge.ui.datetime-range-picker",
        bundleKey = "datetime-range",
        name = "DateTime Range Picker",
        defaultMetaName = "DateTimeRangePicker",
        description = "Dual-calendar date/time range selector with shift & batch quick presets outputting UTC epoch milliseconds.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when the selected date/time range changes or is cleared."),
        ),
    )

    val FLOW_DIAGRAM = ForgeComponentSpec(
        id = "forge.ui.flow-diagram",
        bundleKey = "flow-diagram",
        name = "Flow Diagram",
        defaultMetaName = "FlowDiagram",
        description = "Interactive node-and-edge graph powered by React Flow and ELK auto-layout with embedded Perspective View nodes.",
        events = listOf(
            ForgeEventSpec("onNodeClick", "Fired when a diagram node is clicked."),
            ForgeEventSpec("onEdgeClick", "Fired when a diagram edge is clicked."),
            ForgeEventSpec("onConnect", "Fired when two node handles are connected."),
            ForgeEventSpec("onNodesChange", "Fired when nodes move, resize, select, or are deleted."),
            ForgeEventSpec("onEdgesChange", "Fired when edges are added, selected, or deleted."),
            ForgeEventSpec("onPaneClick", "Fired when the empty canvas background is clicked."),
            ForgeEventSpec("onViewportChange", "Fired when pan/zoom viewport changes."),
        ),
    )

    val ZOOM_PAN = ForgeComponentSpec(
        id = "forge.ui.zoom-pan",
        bundleKey = "zoom-pan",
        name = "Zoom & Pan",
        defaultMetaName = "ZoomPan",
        description = "Hardware-accelerated pan and zoom container that wraps any Perspective View with fit/reset controls.",
        events = listOf(
            ForgeEventSpec("onViewportChange", "Fired when zoom scale or pan offset changes."),
            ForgeEventSpec("onReset", "Fired when the viewport is reset or fitted to bounds."),
        ),
    )

    val CALENDAR = ForgeComponentSpec(
        id = "forge.ui.calendar",
        bundleKey = "calendar",
        name = "Calendar",
        defaultMetaName = "Calendar",
        description = "Interactive scheduling calendar with drag/resize, resource lanes, and bounded RRULE recurrence expansion.",
        events = listOf(
            ForgeEventSpec("onEventSelect", "Fired when an event is clicked."),
            ForgeEventSpec("onEventDoubleClick", "Fired when an event is double-clicked."),
            ForgeEventSpec("onEventMove", "Fired when an event is dragged to a new time or resource."),
            ForgeEventSpec("onEventResize", "Fired when an event duration is resized."),
            ForgeEventSpec("onSlotSelect", "Fired when an empty time slot or range is selected."),
            ForgeEventSpec("onRangeChange", "Fired when the visible date window or view mode changes."),
        ),
    )

    val CASCADER = ForgeComponentSpec(
        id = "forge.ui.cascader",
        bundleKey = "cascader",
        name = "Cascader",
        defaultMetaName = "Cascader",
        description = "Compact multi-level hierarchical selector (Site -> Area -> Line -> Equipment) with search and multi-select.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when the selected hierarchy path(s) change or are cleared."),
        ),
    )

    val ECHARTS = ForgeComponentSpec(
        id = "forge.ui.echarts",
        bundleKey = "echarts",
        name = "ECharts 6",
        defaultMetaName = "ECharts",
        description = "Apache ECharts 6 visualization component with Canvas/SVG rendering, auto Perspective theme, and typed Python delegate.",
        events = listOf(
            ForgeEventSpec("onChartClick", "Fired when a chart data element is clicked (flat payload)."),
            ForgeEventSpec("onDataZoom", "Fired when a dataZoom slider or inside zoom changes."),
            ForgeEventSpec("onLegendSelectChanged", "Fired when legend visibility is toggled."),
            ForgeEventSpec("onBrushSelected", "Fired when a brush selection finishes."),
        ),
    )

    val RICH_TEXT_EDITOR = ForgeComponentSpec(
        id = "forge.ui.rich-text-editor",
        bundleKey = "rich-text",
        name = "Rich Text Editor",
        defaultMetaName = "RichTextEditor",
        description = "TipTap-powered rich text editor for formatted operator shift notes, procedures, and annotations.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when editor HTML/text content changes."),
            ForgeEventSpec("onBlur", "Fired when the editor loses focus."),
        ),
    )

    val MAP = ForgeComponentSpec(
        id = "forge.ui.map",
        bundleKey = "map",
        name = "Map (MapLibre GL)",
        defaultMetaName = "Map",
        description = "WebGL 2D/3D geospatial map powered by MapLibre GL with GeoJSON layers, markers, and embedded Perspective View popups.",
        events = listOf(
            ForgeEventSpec("onMapLoad", "Fired when the MapLibre map finishes loading."),
            ForgeEventSpec("onMapClick", "Fired when the map canvas is clicked."),
            ForgeEventSpec("onMarkerClick", "Fired when an interactive marker is clicked."),
            ForgeEventSpec("onMoveEnd", "Fired when map center, zoom, pitch, or bearing settles."),
        ),
    )

    // ===== v0.2 Industrial + shadcn Overlay Pack + Productivity =====
    val SFC_MONITOR = ForgeComponentSpec(
        id = "forge.ui.sfc-monitor",
        bundleKey = "sfc-monitor",
        name = "SFC Monitor",
        defaultMetaName = "SfcMonitor",
        description = "Live IEC 61131-3 / Ignition SFC & ISA-88 phase state-machine monitor with ELK layout, variable inspector, and operator controls.",
        events = listOf(
            ForgeEventSpec("onStepSelect", "Fired when an SFC step or transition is selected."),
            ForgeEventSpec("onAction", "Fired when an operator triggers start, pause, resume, cancel, or forceTransition."),
            ForgeEventSpec("onSubChartDrill", "Fired when an operator drills into an enclosing step sub-chart."),
        ),
    )

    val DATA_GRID = ForgeComponentSpec(
        id = "forge.ui.data-grid",
        bundleKey = "data-grid",
        name = "Data Grid",
        defaultMetaName = "DataGrid",
        description = "Virtualized TanStack Table industrial data grid with auto-inferred columns, Excel-style per-column filter popovers, responsive +N column auto-collapse with detail rows, Excel/CSV/PDF exports, status pills, footer totals, quick filters, row actions, and embedded View expansion.",
        events = listOf(
            ForgeEventSpec("onRowClick", "Fired when a data grid row is clicked."),
            ForgeEventSpec("onSelectionChange", "Fired when row selection changes."),
            ForgeEventSpec("onCellEdit", "Fired when an editable cell value is committed."),
            ForgeEventSpec("onSortChange", "Fired when column sort state changes."),
            ForgeEventSpec("onFilterChange", "Fired when column filters, quick filter, or global search change."),
            ForgeEventSpec("onActionClick", "Fired when a selection-gated row action button is clicked."),
        ),
    )

    val GANTT = ForgeComponentSpec(
        id = "forge.ui.gantt",
        bundleKey = "gantt",
        name = "Gantt / Resource Timeline",
        defaultMetaName = "GanttChart",
        description = "Resource-occupancy production and batch timeline with hour/day/week scales, progress overlays, and current-time marker.",
        events = listOf(
            ForgeEventSpec("onTaskClick", "Fired when a timeline task bar is clicked."),
            ForgeEventSpec("onSlotClick", "Fired when an empty resource time lane is clicked."),
            ForgeEventSpec("onScaleChange", "Fired when the timeline zoom scale changes."),
        ),
    )

    val COMMAND_PALETTE = ForgeComponentSpec(
        id = "forge.ui.command-palette",
        bundleKey = "command-palette",
        name = "Command Palette",
        defaultMetaName = "CommandPalette",
        description = "Keyboard-first Cmd/Ctrl+K command palette (cmdk) for fast navigation across screens, equipment, and operator actions.",
        events = listOf(
            ForgeEventSpec("onSelect", "Fired when a command item is chosen."),
            ForgeEventSpec("onOpenChange", "Fired when the palette opens or closes."),
        ),
    )

    val TOASTER = ForgeComponentSpec(
        id = "forge.ui.toaster",
        bundleKey = "toaster",
        name = "Toaster",
        defaultMetaName = "Toaster",
        description = "Stacked non-blocking operator toast notifications powered by Sonner with typed Python notify() and dismiss() methods.",
        events = listOf(
            ForgeEventSpec("onDismiss", "Fired when a toast notification is dismissed."),
        ),
    )

    val SHEET = ForgeComponentSpec(
        id = "forge.ui.sheet",
        bundleKey = "sheet",
        name = "Sheet / Drawer",
        defaultMetaName = "Sheet",
        description = "Slide-over Radix drawer mounting any live Perspective View from left, right, top, or bottom.",
        events = listOf(
            ForgeEventSpec("onOpenChange", "Fired when the drawer open state changes."),
            ForgeEventSpec("onClose", "Fired when the drawer closes with the close reason."),
        ),
    )

    val SPLIT_PANE = ForgeComponentSpec(
        id = "forge.ui.split-pane",
        bundleKey = "split-pane",
        name = "Resizable Split Pane",
        defaultMetaName = "SplitPane",
        description = "Draggable horizontal or vertical split panels mounting live Perspective Views with collapsible panes and saved layouts.",
        events = listOf(
            ForgeEventSpec("onLayout", "Fired when panel percentage sizes change."),
        ),
    )

    val COMBOBOX = ForgeComponentSpec(
        id = "forge.ui.combobox",
        bundleKey = "combobox",
        name = "Combobox / Multi-Select",
        defaultMetaName = "Combobox",
        description = "Searchable single or multi-select combobox with option groups, tag pills, and optional creatable values.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when selected value(s) change or are cleared."),
            ForgeEventSpec("onCreateOption", "Fired when a user creates a new custom option."),
        ),
    )

    val CODE_EDITOR = ForgeComponentSpec(
        id = "forge.ui.code-editor",
        bundleKey = "code-editor",
        name = "Code Editor",
        defaultMetaName = "CodeEditor",
        description = "CodeMirror 6 syntax-highlighted JSON, Python, SQL, and JavaScript editor with live JSON validation and formatting.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when editor content changes."),
            ForgeEventSpec("onBlur", "Fired when the editor loses focus."),
        ),
    )

    val FILE_DROPZONE = ForgeComponentSpec(
        id = "forge.ui.file-dropzone",
        bundleKey = "file-dropzone",
        name = "File Dropzone",
        defaultMetaName = "FileDropzone",
        description = "Multi-file drag-and-drop uploader with type/size validation, image previews, and base64/text payload emission.",
        events = listOf(
            ForgeEventSpec("onFilesSelected", "Fired when files are selected or dropped."),
            ForgeEventSpec("onUpload", "Fired when the operator confirms uploading queued files."),
            ForgeEventSpec("onFileRemove", "Fired when a queued file is removed."),
        ),
    )

    // ===== v0.3 shadcn Pack 2 (Menus, Overlays, Containers) =====
    val DROPDOWN_MENU = ForgeComponentSpec(
        id = "forge.ui.dropdown-menu",
        bundleKey = "dropdown-menu",
        name = "Dropdown Menu",
        defaultMetaName = "DropdownMenu",
        description = "Accessible shadcn/Radix action dropdown menu with grouped items, keyboard shortcuts, and destructive actions.",
        events = listOf(
            ForgeEventSpec("onSelect", "Fired when a menu item is selected."),
            ForgeEventSpec("onOpenChange", "Fired when the menu opens or closes."),
        ),
    )

    val CONTEXT_MENU = ForgeComponentSpec(
        id = "forge.ui.context-menu",
        bundleKey = "context-menu",
        name = "Context Menu",
        defaultMetaName = "ContextMenu",
        description = "Right-click shadcn/Radix context menu wrapping any live embedded Perspective View with grouped operator actions.",
        events = listOf(
            ForgeEventSpec("onSelect", "Fired when a context menu item is selected."),
            ForgeEventSpec("onOpenChange", "Fired when the context menu opens or closes."),
        ),
    )

    val POPOVER = ForgeComponentSpec(
        id = "forge.ui.popover",
        bundleKey = "popover",
        name = "Popover",
        defaultMetaName = "Popover",
        description = "Anchored shadcn/Radix floating popover mounting any live embedded Perspective View with parameters.",
        events = listOf(
            ForgeEventSpec("onOpenChange", "Fired when the popover opens or closes."),
        ),
    )

    val ALERT_DIALOG = ForgeComponentSpec(
        id = "forge.ui.alert-dialog",
        bundleKey = "alert-dialog",
        name = "Alert Dialog",
        defaultMetaName = "AlertDialog",
        description = "Focus-trapped shadcn/Radix confirmation dialog for critical plant actions with optional phrase interlock.",
        events = listOf(
            ForgeEventSpec("onConfirm", "Fired when the operator confirms the dialog."),
            ForgeEventSpec("onCancel", "Fired when the operator cancels or dismisses the dialog."),
            ForgeEventSpec("onOpenChange", "Fired when dialog open state changes."),
        ),
    )

    val TABS = ForgeComponentSpec(
        id = "forge.ui.tabs",
        bundleKey = "tabs",
        name = "Tabs",
        defaultMetaName = "Tabs",
        description = "Accessible shadcn/Radix tab container (pills or underline) mounting a live embedded Perspective View per tab.",
        events = listOf(
            ForgeEventSpec("onTabChange", "Fired when the active tab changes."),
        ),
    )

    val ACCORDION = ForgeComponentSpec(
        id = "forge.ui.accordion",
        bundleKey = "accordion",
        name = "Accordion",
        defaultMetaName = "Accordion",
        description = "Accessible shadcn/Radix collapsible accordion for SOP checklists, batch phases, or embedded Perspective Views.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when expanded accordion sections change."),
        ),
    )

    // ===== v0.5 Navigation =====
    val SIDE_NAV = ForgeComponentSpec(
        id = "forge.ui.side-nav",
        bundleKey = "side-nav",
        name = "Side Nav",
        defaultMetaName = "SideNav",
        description = "Industrial side navigation supporting collapsible sticky sections, icon rail with hover flyouts, quick search, environment switcher, user chip, ISA-95 drill-down hierarchy, and ISA-18.2 alarm priority marks & rollups.",
        events = listOf(
            ForgeEventSpec("onNavigate", "Fired when a navigation item, search result, or display link is selected."),
            ForgeEventSpec("onFooterClick", "Fired when a pinned footer action is clicked."),
            ForgeEventSpec("onAlarmListClick", "Fired when the alarm summary bar's Alarm List action is clicked."),
            ForgeEventSpec("onCollapseChange", "Fired when the sidebar collapses to icon rail or expands."),
            ForgeEventSpec("onLevelChange", "Fired when drilling up or down an ISA-95 hierarchy level."),
            ForgeEventSpec("onClose", "Fired when Escape is pressed to close a docked drawer."),
            ForgeEventSpec("onEnvChange", "Fired when the environment/site switcher selection changes."),
            ForgeEventSpec("onUserClick", "Fired when the pinned footer user avatar chip is clicked."),
            ForgeEventSpec("onUserThemeChange", "Fired when a Perspective theme is chosen inside the Side Nav user profile pane."),
            ForgeEventSpec("onUserAction", "Fired when a custom operator action is clicked inside the Side Nav user profile pane."),
            ForgeEventSpec("onSignIn", "Fired when Sign In is clicked inside the Side Nav user profile pane."),
            ForgeEventSpec("onSwitchUser", "Fired when Switch User is clicked inside the Side Nav user profile pane."),
            ForgeEventSpec("onSignOut", "Fired when Sign Out is clicked inside the Side Nav user profile pane."),
        ),
    )

    // ===== v0.6 Workspace Primitives =====
    val STAT_CARD = ForgeComponentSpec(
        id = "forge.ui.stat-card",
        bundleKey = "stat-card",
        name = "Stat Card",
        defaultMetaName = "StatCard",
        description = "Tinted KPI summary card with tabular value, unit, delta badge, multi-source icon, optional inline sparkline, and Ignition theme sync.",
        events = listOf(
            ForgeEventSpec("onClick", "Fired when a clickable stat card is activated."),
        ),
    )

    val SEGMENTED = ForgeComponentSpec(
        id = "forge.ui.segmented",
        bundleKey = "segmented",
        name = "Segmented Control",
        defaultMetaName = "Segmented",
        description = "Accessible segmented pill/tab selector with optional counts, icons, keyboard arrow navigation, and touch-sized HMI variant.",
        events = listOf(
            ForgeEventSpec("onChange", "Fired when the selected segmented option changes."),
        ),
    )

    val BREADCRUMB = ForgeComponentSpec(
        id = "forge.ui.breadcrumb",
        bundleKey = "breadcrumb",
        name = "Asset Breadcrumb",
        defaultMetaName = "Breadcrumb",
        description = "ISA-95 plant-floor asset breadcrumb with clickable ancestors, sibling switcher dropdowns on separators, and ISA-18.2 shape+number alarm marks.",
        events = listOf(
            ForgeEventSpec("onNavigate", "Fired when an ancestor crumb or sibling dropdown item is selected."),
        ),
    )

    val USER_PROFILE = ForgeComponentSpec(
        id = "forge.ui.user-profile",
        bundleKey = "user-profile",
        name = "User Profile",
        defaultMetaName = "UserProfile",
        description = "Ignition-centric user card, header chip, and profile popover/drawer showing Perspective auth status, IdP, roles, security levels, live theme switcher, session diagnostics, and Sign In / Switch User / Sign Out actions.",
        events = listOf(
            ForgeEventSpec("onOpenChange", "Fired when the profile popover or drawer opens or closes."),
            ForgeEventSpec("onThemeChange", "Fired when the operator selects a Perspective theme inside the profile pane."),
            ForgeEventSpec("onAction", "Fired when a custom operator action row is activated."),
            ForgeEventSpec("onSignIn", "Fired when the Sign In button is clicked for an anonymous session."),
            ForgeEventSpec("onSwitchUser", "Fired when Switch User is clicked for shared HMI / badge handoff."),
            ForgeEventSpec("onSignOut", "Fired when Sign Out is clicked."),
        ),
    )

    // ===== v0.7 HMI Primitives =====
    val DEVICE_TILE = ForgeComponentSpec(
        id = "forge.ui.device-tile",
        bundleKey = "device-tile",
        name = "Device Tile",
        defaultMetaName = "DeviceTile",
        description = "P&ID device tile combining a device symbol and state with status chips, an ISA-18.2 alarm border and mark, and a tag and value readout. Scales to its box and keeps the symbol centred.",
        events = listOf(
            ForgeEventSpec("onClick", "Fired when an interactive tile is clicked, or activated with Enter or Space. Carries symbol, tag and state."),
        ),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val DEVICE_SYMBOL = ForgeComponentSpec(
        id = "forge.ui.device-symbol",
        bundleKey = "device-symbol",
        name = "Device Symbol",
        defaultMetaName = "DeviceSymbol",
        description = "P&ID device symbol (pump, motor, valves, agitator, conveyor, vessel and more) with state shown by fill and outline, with quarter-turn rotation and mirroring.",
        events = emptyList(),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val STATUS_CHIP = ForgeComponentSpec(
        id = "forge.ui.status-chip",
        bundleKey = "status-chip",
        name = "Status Chip",
        defaultMetaName = "StatusChip",
        description = "Command source, mode or condition chip such as OPER, AUTO, ILK or BYP, as a short rectangle or a long pill.",
        events = emptyList(),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val ALARM_MARK = ForgeComponentSpec(
        id = "forge.ui.alarm-mark",
        bundleKey = "alarm-mark",
        name = "Alarm Mark",
        defaultMetaName = "AlarmMark",
        description = "ISA-18.2 alarm mark by shape, number and colour, for active, acknowledged, cleared, shelved and suppressed alarms.",
        events = emptyList(),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val VALUE_READOUT = ForgeComponentSpec(
        id = "forge.ui.value-readout",
        bundleKey = "value-readout",
        name = "Value Readout",
        defaultMetaName = "ValueReadout",
        description = "Process value with unit, good, bad, stale and uncertain quality marking, and an alarm limit fill.",
        events = emptyList(),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val STATUS_INDICATOR = ForgeComponentSpec(
        id = "forge.ui.status-indicator",
        bundleKey = "status-indicator",
        name = "Status Indicator",
        defaultMetaName = "StatusIndicator",
        description = "Compact state mark told apart by shape alone, with an optional label.",
        events = emptyList(),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val INSTRUMENT_BUBBLE = ForgeComponentSpec(
        id = "forge.ui.instrument-bubble",
        bundleKey = "instrument-bubble",
        name = "Instrument Bubble",
        defaultMetaName = "InstrumentBubble",
        description = "ISA-5.1 instrument bubble with function letters and loop number, for field instruments and shared displays.",
        events = listOf(
            ForgeEventSpec("onClick", "Fired when an interactive bubble is clicked, or activated with Enter or Space. Carries letters and number."),
        ),
        paletteCategory = ForgeMeta.HMI_PALETTE_CATEGORY,
    )

    val ALL: List<ForgeComponentSpec> = listOf(
        DATE_TIME_RANGE_PICKER,
        FLOW_DIAGRAM,
        ZOOM_PAN,
        CALENDAR,
        CASCADER,
        ECHARTS,
        RICH_TEXT_EDITOR,
        MAP,
        SFC_MONITOR,
        DATA_GRID,
        GANTT,
        COMMAND_PALETTE,
        TOASTER,
        SHEET,
        SPLIT_PANE,
        COMBOBOX,
        CODE_EDITOR,
        FILE_DROPZONE,
        DROPDOWN_MENU,
        CONTEXT_MENU,
        POPOVER,
        ALERT_DIALOG,
        TABS,
        ACCORDION,
        SIDE_NAV,
        STAT_CARD,
        SEGMENTED,
        BREADCRUMB,
        USER_PROFILE,
        DEVICE_TILE,
        DEVICE_SYMBOL,
        STATUS_CHIP,
        ALARM_MARK,
        VALUE_READOUT,
        STATUS_INDICATOR,
        INSTRUMENT_BUBBLE,
    )
}
