import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AbstractUIElementStore,
  ComponentMeta,
  ComponentProps,
  ComponentStoreDelegate,
  PComponent,
  PropertyTree,
} from '@inductiveautomation/perspective-client'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  FilterX,
} from 'lucide-react'
import '@/shared/theme.css'
import './data-grid.css'
import { EmbeddedPerspectiveView } from '@/shared/EmbeddedPerspectiveView'
import { ForgeBridgeDelegate, useForgeBridge } from '@/shared/jsBridge'
import { ColumnFilterPopover } from './ColumnFilterPopover'
import {
  ColumnFilterState,
  computeFooterSummary,
  evaluateColumnFilter,
  exportRowsToCsv,
  exportRowsToPdf,
  exportRowsToXlsx,
  formatCellText,
  getCellRawValue,
  GridColumnSpec,
  inferColumnsFromRows,
} from './exportUtils'

export { exportRowsToCsv, exportRowsToPdf, exportRowsToXlsx }
export type { ColumnFilterState, GridColumnSpec }

export const DATA_GRID_COMPONENT_TYPE = 'forge.ui.data-grid'

export interface GridQuickFilterSpec {
  columnId: string
  options?: string[]
  showAll?: boolean
  allLabel?: string
}

export interface GridRowActionSpec {
  id: string
  label: string
  variant?: 'default' | 'primary' | 'danger'
  requireSelection?: boolean
}

export interface DataGridProps {
  columns: GridColumnSpec[]
  rows: Record<string, unknown>[]
  rowIdKey: string
  searchable: boolean
  selectable: boolean
  multiSelect: boolean
  striped: boolean
  dense: boolean
  showColumnToggle: boolean
  showExportCsv: boolean
  showExportExcel?: boolean
  showExportPdf?: boolean
  exportFileName?: string
  exportTitle?: string
  filterable?: boolean
  responsiveCollapse?: boolean
  detailFields?: string[]
  quickFilter?: GridQuickFilterSpec | null
  rowActions?: GridRowActionSpec[]
  selectionHint?: string
  expandableViewPath: string
  rowHeight: number
}

function badgeClass(value: string): string {
  const v = value.toUpperCase()
  if (
    v.includes('RUN') ||
    v.includes('OK') ||
    v.includes('GOOD') ||
    v.includes('ONLINE') ||
    v.includes('COMPLET') ||
    v.includes('AVAIL')
  ) {
    return 'forge-badge forge-badge-success'
  }
  if (
    v.includes('WARN') ||
    v.includes('HOLD') ||
    v.includes('PAUS') ||
    v.includes('PEND') ||
    v.includes('QUAR') ||
    v.includes('TEST') ||
    v.includes('IQC')
  ) {
    return 'forge-badge forge-badge-warning'
  }
  if (
    v.includes('FAULT') ||
    v.includes('ERR') ||
    v.includes('ALARM') ||
    v.includes('FAIL') ||
    v.includes('DEFECT') ||
    v.includes('EXPIR')
  ) {
    return 'forge-badge forge-badge-danger'
  }
  return 'forge-badge'
}

function statusTone(value: string, customMap?: Record<string, string>): { cls: string; customColor?: string } {
  if (customMap) {
    const exact = customMap[value] ?? customMap[value.toUpperCase()] ?? customMap[value.toLowerCase()]
    if (exact) return { cls: 'forge-grid-status-pill', customColor: exact }
  }
  const v = value.toUpperCase()
  if (v.includes('AVAIL') || v.includes('RUN') || v.includes('OK') || v.includes('GOOD') || v.includes('COMPLET') || v.includes('PASS')) {
    return { cls: 'forge-grid-status-pill is-success' }
  }
  if (v.includes('DEFECT') || v.includes('FAULT') || v.includes('FAIL') || v.includes('ERR') || v.includes('EXPIR') || v.includes('REJECT')) {
    return { cls: 'forge-grid-status-pill is-danger' }
  }
  if (v.includes('HOLD') || v.includes('QUAR') || v.includes('WARN') || v.includes('PEND') || v.includes('IQC') || v.includes('TEST')) {
    return { cls: 'forge-grid-status-pill is-warning' }
  }
  if (v.includes('CONSUM') || v.includes('IDLE') || v.includes('ARCHIV') || v.includes('CLOSE')) {
    return { cls: 'forge-grid-status-pill is-muted' }
  }
  return { cls: 'forge-grid-status-pill is-info' }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  if (typeof URL === 'undefined' || typeof document === 'undefined') return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function DataGridComponent({
  props,
  emit,
  store,
  componentEvents,
}: ComponentProps<DataGridProps>) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [colFilters, setColFilters] = useState<Record<string, ColumnFilterState>>({})
  const [activeQuickValue, setActiveQuickValue] = useState<string>('__ALL__')
  const [openFilter, setOpenFilter] = useState<{
    colId: string
    rect: { top: number; left: number; bottom: number; right: number }
  } | null>(null)
  const [colMenuOpen, setColMenuOpen] = useState(false)
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({})
  const [editingCell, setEditingCell] = useState<{ rowId: string; colId: string; value: string } | null>(null)
  const [containerWidth, setContainerWidth] = useState<number>(0)

  const data = useMemo(() => (Array.isArray(props.rows) ? props.rows : []), [props.rows])
  const colSpecs = useMemo<GridColumnSpec[]>(() => {
    if (Array.isArray(props.columns) && props.columns.length > 0) return props.columns
    return inferColumnsFromRows(data)
  }, [props.columns, data])

  // Track scroll container width when responsiveCollapse is enabled
  useEffect(() => {
    if (!props.responsiveCollapse || typeof ResizeObserver === 'undefined') {
      setContainerWidth(0)
      return
    }
    const el = scrollRef.current
    if (!el) return
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [props.responsiveCollapse])

  // Compute responsive overflow columns (higher priority number collapses first; default right-to-left)
  const responsiveHiddenIds = useMemo<Set<string>>(() => {
    if (!props.responsiveCollapse || containerWidth <= 0 || colSpecs.length <= 2) {
      return new Set()
    }
    const userVisible = colSpecs.filter((c) => columnVisibility[c.id] !== false)
    const chromeReserved = (props.selectable ? 36 : 0) + 34 // checkbox + expand chevron
    const available = Math.max(200, containerWidth - chromeReserved)

    // Sort candidates by keep-priority ascending (pinned & lower priority stay visible longest)
    const filterPad = props.filterable !== false ? 24 : 0
    const ordered = userVisible.map((col, idx) => ({
      col,
      idx,
      keepRank: col.pinned === 'left' ? -1000 + idx : col.priority ?? idx + 1,
      minW: (col.minWidth ?? col.width ?? 130) + filterPad,
    }))
    const byKeep = [...ordered].sort((a, b) => a.keepRank - b.keepRank)

    let used = 0
    const kept = new Set<string>()
    for (const item of byKeep) {
      if (kept.size === 0 || used + item.minW <= available) {
        kept.add(item.col.id)
        used += item.minW
      }
    }
    const hidden = new Set<string>()
    for (const item of ordered) {
      if (!kept.has(item.col.id)) hidden.add(item.col.id)
    }
    return hidden
  }, [props.responsiveCollapse, props.filterable, containerWidth, colSpecs, columnVisibility, props.selectable])

  const detailColumns = useMemo<GridColumnSpec[]>(() => {
    const out: GridColumnSpec[] = []
    const seen = new Set<string>()
    for (const col of colSpecs) {
      if (responsiveHiddenIds.has(col.id)) {
        out.push(col)
        seen.add(col.id)
      }
    }
    for (const field of props.detailFields ?? []) {
      if (seen.has(field)) continue
      const existing = colSpecs.find((c) => c.id === field || c.accessorKey === field)
      if (existing) {
        out.push(existing)
      } else {
        out.push({
          id: field,
          accessorKey: field,
          header: field.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' '),
        })
      }
      seen.add(field)
    }
    return out
  }, [colSpecs, responsiveHiddenIds, props.detailFields])

  const quickFilterSpec = props.quickFilter && props.quickFilter.columnId ? props.quickFilter : null
  const quickOptions = useMemo<string[]>(() => {
    if (!quickFilterSpec) return []
    if (Array.isArray(quickFilterSpec.options) && quickFilterSpec.options.length > 0) {
      return quickFilterSpec.options
    }
    const col = colSpecs.find((c) => c.id === quickFilterSpec.columnId || c.accessorKey === quickFilterSpec.columnId)
    const vals = new Set<string>()
    for (const r of data) {
      const v = col ? getCellRawValue(r, col) : r[quickFilterSpec.columnId]
      if (v !== null && v !== undefined && String(v).trim() !== '') vals.add(String(v))
    }
    return [...vals].sort()
  }, [quickFilterSpec, colSpecs, data])

  // Apply quickFilter + per-column filters before TanStack table sorting & global search
  const preFilteredData = useMemo(() => {
    const activeEntries = Object.entries(colFilters)
    const quickCol = quickFilterSpec
      ? colSpecs.find((c) => c.id === quickFilterSpec.columnId || c.accessorKey === quickFilterSpec.columnId)
      : undefined

    if (activeEntries.length === 0 && (!quickFilterSpec || activeQuickValue === '__ALL__')) {
      return data
    }
    return data.filter((row) => {
      if (quickFilterSpec && activeQuickValue !== '__ALL__') {
        const qVal = quickCol ? getCellRawValue(row, quickCol) : row[quickFilterSpec.columnId]
        if (String(qVal ?? '').toLowerCase() !== activeQuickValue.toLowerCase()) return false
      }
      for (const [colId, filter] of activeEntries) {
        const col = colSpecs.find((c) => c.id === colId)
        const rawVal = col ? getCellRawValue(row, col) : row[colId]
        if (!evaluateColumnFilter(rawVal, filter)) return false
      }
      return true
    })
  }, [data, colFilters, colSpecs, quickFilterSpec, activeQuickValue])

  const effectiveVisibility = useMemo<VisibilityState>(() => {
    const vis: VisibilityState = { ...columnVisibility }
    responsiveHiddenIds.forEach((id) => {
      vis[id] = false
    })
    return vis
  }, [columnVisibility, responsiveHiddenIds])

  const columns = useMemo<ColumnDef<Record<string, unknown>>[]>(() => {
    return colSpecs.map((col) => ({
      id: col.id,
      accessorKey: col.accessorKey || col.id,
      header: col.header,
      enableSorting: col.sortable !== false,
      size: col.width,
      meta: col,
    }))
  }, [colSpecs])

  const table = useReactTable({
    data: preFilteredData,
    columns,
    state: { sorting, globalFilter, rowSelection, columnVisibility: effectiveVisibility },
    getRowId: (row, index) => String(row[props.rowIdKey] ?? index),
    enableRowSelection: props.selectable,
    enableMultiRowSelection: props.multiSelect,
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater
      setSorting(next)
      componentEvents.fireComponentEvent('onSortChange', { sorting: next })
    },
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: (updater) => {
      const next = typeof updater === 'function' ? updater(rowSelection) : updater
      setRowSelection(next)
      const selectedIds = Object.keys(next).filter((k) => next[k])
      const selectedRows = table
        .getRowModel()
        .rows.filter((r) => next[r.id])
        .map((r) => r.original)
      componentEvents.fireComponentEvent('onSelectionChange', {
        selectedRowIds: selectedIds,
        selectedRows,
      })
    },
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })

  const filteredRows = table.getRowModel().rows
  const rowVirtualizer = useVirtualizer({
    count: filteredRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => props.rowHeight || 38,
    overscan: 8,
  })

  const visibleColSpecs = colSpecs.filter((c) => effectiveVisibility[c.id] !== false)
  const exportColSpecs = colSpecs.filter((c) => columnVisibility[c.id] !== false)
  const canExpand = Boolean(props.expandableViewPath) || detailColumns.length > 0
  const hasFooterSummary = visibleColSpecs.some((c) => Boolean(c.summary))
  const hasAnyFilter =
    Boolean(globalFilter.trim()) ||
    Object.keys(colFilters).length > 0 ||
    (quickFilterSpec !== null && activeQuickValue !== '__ALL__')

  const applyColumnFilter = useCallback(
    (colId: string, nextFilter: ColumnFilterState | null) => {
      setColFilters((prev) => {
        const next = { ...prev }
        if (nextFilter) next[colId] = nextFilter
        else delete next[colId]
        componentEvents.fireComponentEvent('onFilterChange', {
          columnFilters: next,
          globalFilter,
          quickFilter: activeQuickValue === '__ALL__' ? '' : activeQuickValue,
        })
        return next
      })
      setOpenFilter(null)
    },
    [componentEvents, globalFilter, activeQuickValue],
  )

  const clearAllFilters = useCallback(() => {
    setColFilters({})
    setGlobalFilter('')
    setActiveQuickValue('__ALL__')
    componentEvents.fireComponentEvent('onFilterChange', {
      columnFilters: {},
      globalFilter: '',
      quickFilter: '',
    })
  }, [componentEvents])

  const exportBaseName = (props.exportFileName || 'export').replace(/\.(csv|xlsx|pdf)$/i, '')

  const handleDownloadCsv = useCallback(() => {
    const csv = exportRowsToCsv(
      exportColSpecs,
      filteredRows.map((r) => r.original),
    )
    if (typeof Blob === 'undefined') return
    triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${exportBaseName}.csv`)
  }, [exportColSpecs, filteredRows, exportBaseName])

  const handleDownloadExcel = useCallback(() => {
    const bytes = exportRowsToXlsx(
      exportColSpecs,
      filteredRows.map((r) => r.original),
      props.exportTitle || 'Data',
    )
    if (typeof Blob === 'undefined') return
    triggerBlobDownload(
      new Blob([bytes as unknown as BlobPart], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      `${exportBaseName}.xlsx`,
    )
  }, [exportColSpecs, filteredRows, props.exportTitle, exportBaseName])

  const handleDownloadPdf = useCallback(() => {
    const bytes = exportRowsToPdf(
      exportColSpecs,
      filteredRows.map((r) => r.original),
      props.exportTitle || 'Data Export',
    )
    if (typeof Blob === 'undefined') return
    triggerBlobDownload(
      new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
      `${exportBaseName}.pdf`,
    )
  }, [exportColSpecs, filteredRows, props.exportTitle, exportBaseName])

  const stateRef = useRef({ filteredRows, rowSelection, exportColSpecs, colFilters })
  stateRef.current = { filteredRows, rowSelection, exportColSpecs, colFilters }

  useForgeBridge(store, () => ({
    getSelectedRows: () =>
      stateRef.current.filteredRows
        .filter((r) => stateRef.current.rowSelection[r.id])
        .map((r) => r.original),
    getFilteredRows: () => stateRef.current.filteredRows.map((r) => r.original),
    clearSelection: () => setRowSelection({}),
    setGlobalFilter: (a: { query?: string } = {}) => setGlobalFilter(a.query ?? ''),
    setColumnFilter: (a: { columnId?: string; filter?: ColumnFilterState | null } = {}) => {
      if (a.columnId) applyColumnFilter(a.columnId, a.filter ?? null)
    },
    clearFilters: () => clearAllFilters(),
    exportCsv: () =>
      exportRowsToCsv(
        stateRef.current.exportColSpecs,
        stateRef.current.filteredRows.map((r) => r.original),
      ),
    exportExcel: () => {
      handleDownloadExcel()
      return true
    },
    exportPdf: () => {
      handleDownloadPdf()
      return true
    },
    scrollToRow: (a: { index?: number } = {}) => {
      if (typeof a.index === 'number') rowVirtualizer.scrollToIndex(a.index)
    },
  }))

  const commitEdit = (
    rowIndex: number,
    rowId: string,
    colId: string,
    oldValue: unknown,
    rawNew: string,
    colType?: string,
  ) => {
    const parsed =
      colType === 'number' && rawNew !== '' && !Number.isNaN(Number(rawNew)) ? Number(rawNew) : rawNew
    setEditingCell(null)
    if (parsed !== oldValue) {
      componentEvents.fireComponentEvent('onCellEdit', {
        rowId,
        rowIndex,
        columnId: colId,
        oldValue,
        newValue: parsed,
      })
    }
  }

  const selectedRowsList = filteredRows.filter((r) => rowSelection[r.id]).map((r) => r.original)
  const selectedIdsList = filteredRows.filter((r) => rowSelection[r.id]).map((r) => r.id)
  const selectedCount = selectedIdsList.length
  const rowActions = Array.isArray(props.rowActions) ? props.rowActions : []
  const totalColSpan = visibleColSpecs.length + (props.selectable ? 1 : 0) + (canExpand ? 1 : 0)

  // Compute sticky left offsets for pinned columns
  const pinnedOffsets = useMemo(() => {
    const map = new Map<string, number>()
    let left = (canExpand ? 34 : 0) + (props.selectable ? 36 : 0)
    for (const col of visibleColSpecs) {
      if (col.pinned === 'left') {
        map.set(col.id, left)
        left += col.width ?? col.minWidth ?? 140
      }
    }
    return map
  }, [visibleColSpecs, canExpand, props.selectable])

  const openFilterColumn = openFilter ? colSpecs.find((c) => c.id === openFilter.colId) : undefined
  const openFilterRows = useMemo(() => {
    if (!openFilterColumn) return data
    const otherEntries = Object.entries(colFilters).filter(([id]) => id !== openFilterColumn.id)
    if (otherEntries.length === 0) return data
    return data.filter((row) =>
      otherEntries.every(([id, f]) => {
        const c = colSpecs.find((spec) => spec.id === id)
        return evaluateColumnFilter(c ? getCellRawValue(row, c) : row[id], f)
      }),
    )
  }, [data, colFilters, colSpecs, openFilterColumn])

  return (
    <div {...emit({ classes: ['forge-root', 'forge-grid'] })} data-testid="forge-data-grid">
      {/* Optional Integrated Quick-Filter Status Strip */}
      {quickFilterSpec && quickOptions.length > 0 && (
        <div className="forge-grid-quickbar" role="tablist" data-testid="forge-grid-quick-filter">
          {quickFilterSpec.showAll !== false && (
            <button
              type="button"
              role="tab"
              aria-selected={activeQuickValue === '__ALL__'}
              className={`forge-grid-quick-tab ${activeQuickValue === '__ALL__' ? 'is-active' : ''}`}
              data-testid="forge-grid-quick-all"
              onClick={() => setActiveQuickValue('__ALL__')}
            >
              {quickFilterSpec.allLabel || 'All'}
            </button>
          )}
          {quickOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              role="tab"
              aria-selected={activeQuickValue === opt}
              className={`forge-grid-quick-tab ${activeQuickValue === opt ? 'is-active' : ''}`}
              data-testid={`forge-grid-quick-${opt.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => setActiveQuickValue(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
      )}

      {/* Optional Row Actions Bar */}
      {rowActions.length > 0 && (
        <div className="forge-grid-actionbar" data-testid="forge-grid-actionbar">
          <div className="forge-grid-actionbar-left">
            {rowActions.map((act) => {
              const disabled = act.requireSelection !== false && selectedCount === 0
              const variantCls =
                act.variant === 'primary'
                  ? 'forge-btn-primary'
                  : act.variant === 'danger'
                    ? 'forge-btn-danger'
                    : ''
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={disabled}
                  className={`forge-btn ${variantCls}`.trim()}
                  data-testid={`forge-grid-row-action-${act.id}`}
                  onClick={() =>
                    componentEvents.fireComponentEvent('onActionClick', {
                      actionId: act.id,
                      label: act.label,
                      selectedRowIds: selectedIdsList,
                      selectedRows: selectedRowsList,
                    })
                  }
                >
                  {act.label}
                </button>
              )
            })}
          </div>
          <div className="forge-grid-actionbar-right">
            {selectedCount === 0 && (
              <span className="forge-grid-selection-hint">
                {props.selectionHint || 'Select a row to act on it'}
              </span>
            )}
            {hasAnyFilter && (
              <button
                type="button"
                className="forge-btn"
                data-testid="forge-grid-clear-filters"
                onClick={clearAllFilters}
              >
                <FilterX size={13} /> Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Toolbar (Search, Columns, Clear Filters, Excel / CSV / PDF Exports) */}
      {(props.searchable ||
        props.showColumnToggle ||
        props.showExportCsv ||
        props.showExportExcel ||
        props.showExportPdf ||
        (hasAnyFilter && rowActions.length === 0)) && (
        <div className="forge-grid-toolbar">
          {props.searchable ? (
            <input
              type="text"
              className="forge-input forge-grid-search"
              placeholder="Search rows..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
            />
          ) : (
            <span />
          )}

          <div className="forge-grid-actions">
            {hasAnyFilter && rowActions.length === 0 && (
              <button
                type="button"
                className="forge-btn"
                data-testid="forge-grid-clear-filters"
                onClick={clearAllFilters}
              >
                <FilterX size={13} /> Clear filters
              </button>
            )}
            {props.showColumnToggle && (
              <>
                <button
                  type="button"
                  className="forge-btn"
                  onClick={() => setColMenuOpen((o) => !o)}
                >
                  <Columns3 size={13} /> Columns
                </button>
                {colMenuOpen && (
                  <div className="forge-grid-col-menu">
                    {colSpecs.map((col) => {
                      const isChecked = columnVisibility[col.id] !== false
                      return (
                        <label
                          key={col.id}
                          style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              setColumnVisibility((prev) => ({ ...prev, [col.id]: !isChecked }))
                            }
                          />
                          <span>{col.header}</span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </>
            )}
            {props.showExportExcel && (
              <button
                type="button"
                className="forge-btn"
                data-testid="forge-grid-export-excel"
                onClick={handleDownloadExcel}
              >
                <FileSpreadsheet size={13} /> Excel
              </button>
            )}
            {props.showExportCsv && (
              <button
                type="button"
                className="forge-btn"
                data-testid="forge-grid-export-csv"
                onClick={handleDownloadCsv}
              >
                <Download size={13} /> CSV
              </button>
            )}
            {props.showExportPdf && (
              <button
                type="button"
                className="forge-btn"
                data-testid="forge-grid-export-pdf"
                onClick={handleDownloadPdf}
              >
                <FileText size={13} /> PDF
              </button>
            )}
          </div>
        </div>
      )}

      {/* Data Table */}
      <div ref={scrollRef} className="forge-grid-scroll">
        <table className={`forge-grid-table ${props.dense ? 'dense' : ''}`}>
          <thead className="forge-grid-thead">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {canExpand && <th className="forge-grid-th" style={{ width: 34 }} />}
                {props.selectable && (
                  <th className="forge-grid-th" style={{ width: 36 }}>
                    {props.multiSelect && (
                      <input
                        type="checkbox"
                        aria-label="Select all rows"
                        checked={table.getIsAllRowsSelected()}
                        onChange={table.getToggleAllRowsSelectedHandler()}
                      />
                    )}
                  </th>
                )}
                {hg.headers.map((header, hIdx) => {
                  const meta = header.column.columnDef.meta as GridColumnSpec | undefined
                  const sorted = header.column.getIsSorted()
                  const isFilterable = props.filterable !== false && meta?.filterable !== false
                  const isFiltered = Boolean(colFilters[header.column.id])
                  const pinnedLeft = pinnedOffsets.get(header.column.id)
                  return (
                    <th
                      key={header.id}
                      className={`forge-grid-th ${header.column.getCanSort() ? 'sortable' : ''} ${pinnedLeft !== undefined ? 'is-pinned' : ''}`}
                      style={{
                        width: meta?.width,
                        textAlign: meta?.align ?? 'left',
                        left: pinnedLeft,
                      }}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <span className="forge-grid-th-inner">
                        <span className="forge-grid-th-label">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {hIdx === 0 && responsiveHiddenIds.size > 0 && (
                            <span
                              className="forge-grid-overflow-pill"
                              title={`${responsiveHiddenIds.size} hidden columns shown in row details`}
                              data-testid="forge-grid-overflow-pill"
                            >
                              +{responsiveHiddenIds.size}
                            </span>
                          )}
                        </span>
                        <span className="forge-grid-th-icons">
                          {sorted === 'asc' && <ArrowUp size={12} />}
                          {sorted === 'desc' && <ArrowDown size={12} />}
                          {isFilterable && (
                            <button
                              type="button"
                              className={`forge-grid-filter-btn ${isFiltered ? 'is-active' : ''}`}
                              aria-label={`Filter ${meta?.header ?? header.column.id}`}
                              data-testid={`forge-grid-filter-btn-${header.column.id}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                const rect = e.currentTarget.getBoundingClientRect()
                                setOpenFilter((prev) =>
                                  prev?.colId === header.column.id
                                    ? null
                                    : {
                                        colId: header.column.id,
                                        rect: {
                                          top: rect.top,
                                          left: rect.left,
                                          bottom: rect.bottom,
                                          right: rect.right,
                                        },
                                      },
                                )
                              }}
                            >
                              <Filter size={11} />
                            </button>
                          )}
                        </span>
                      </span>
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(1, totalColSpan)}
                  style={{ padding: 20, textAlign: 'center', color: 'var(--forge-text-muted)' }}
                >
                  No matching rows
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const isExpanded = Boolean(expandedRows[row.id])
                return (
                  <React.Fragment key={row.id}>
                    <tr
                      className={`forge-grid-tr ${props.striped ? 'striped' : ''} ${row.getIsSelected() ? 'selected' : ''}`}
                      onClick={() =>
                        componentEvents.fireComponentEvent('onRowClick', {
                          row: row.original,
                          rowIndex: row.index,
                          rowId: row.id,
                        })
                      }
                    >
                      {canExpand && (
                        <td className="forge-grid-td" style={{ width: 34 }}>
                          <button
                            type="button"
                            className="forge-btn forge-btn-icon"
                            aria-label="Expand row"
                            aria-expanded={isExpanded}
                            data-testid={`forge-grid-expand-${row.id}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setExpandedRows((prev) => ({ ...prev, [row.id]: !prev[row.id] }))
                            }}
                          >
                            {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                          </button>
                        </td>
                      )}
                      {props.selectable && (
                        <td className="forge-grid-td" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select row ${row.id}`}
                            checked={row.getIsSelected()}
                            onChange={row.getToggleSelectedHandler()}
                          />
                        </td>
                      )}
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta as GridColumnSpec | undefined
                        const rawVal = cell.getValue()
                        const isEditing =
                          editingCell?.rowId === row.id && editingCell?.colId === cell.column.id
                        const pinnedLeft = pinnedOffsets.get(cell.column.id)

                        return (
                          <td
                            key={cell.id}
                            className={`forge-grid-td ${meta?.type === 'number' ? 'is-num' : ''} ${pinnedLeft !== undefined ? 'is-pinned' : ''}`}
                            style={{
                              textAlign: meta?.align ?? (meta?.type === 'number' ? 'right' : 'left'),
                              left: pinnedLeft,
                            }}
                            onDoubleClick={(e) => {
                              if (!meta?.editable) return
                              e.stopPropagation()
                              setEditingCell({
                                rowId: row.id,
                                colId: cell.column.id,
                                value: rawVal === null || rawVal === undefined ? '' : String(rawVal),
                              })
                            }}
                          >
                            {isEditing && editingCell ? (
                              <input
                                type="text"
                                className="forge-input"
                                style={{ padding: '2px 6px', fontSize: 12 }}
                                autoFocus
                                value={editingCell.value}
                                onChange={(e) =>
                                  setEditingCell((prev) => (prev ? { ...prev, value: e.target.value } : null))
                                }
                                onBlur={() =>
                                  commitEdit(
                                    row.index,
                                    row.id,
                                    cell.column.id,
                                    rawVal,
                                    editingCell.value,
                                    meta?.type,
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    commitEdit(
                                      row.index,
                                      row.id,
                                      cell.column.id,
                                      rawVal,
                                      editingCell.value,
                                      meta?.type,
                                    )
                                  } else if (e.key === 'Escape') {
                                    setEditingCell(null)
                                  }
                                }}
                              />
                            ) : meta?.type === 'status' ? (
                              (() => {
                                const text = String(rawVal ?? '')
                                if (!text) return '—'
                                const st = statusTone(text, meta.statusColors)
                                return (
                                  <span
                                    className={st.cls}
                                    style={
                                      st.customColor
                                        ? {
                                            ['--sg-pill-color' as string]: st.customColor,
                                          }
                                        : undefined
                                    }
                                  >
                                    <span className="forge-grid-status-dot" aria-hidden="true" />
                                    <span>{text}</span>
                                  </span>
                                )
                              })()
                            ) : meta?.type === 'badge' ? (
                              <span className={badgeClass(String(rawVal ?? ''))}>{String(rawVal ?? '')}</span>
                            ) : meta?.type === 'progress' && typeof rawVal === 'number' ? (
                              (() => {
                                const pct = Math.max(
                                  0,
                                  Math.min(100, rawVal <= 1 && rawVal >= 0 ? Math.round(rawVal * 100) : Math.round(rawVal)),
                                )
                                return (
                                  <span className="forge-grid-progress">
                                    <span className="forge-grid-progress-track">
                                      <span className="forge-grid-progress-fill" style={{ width: `${pct}%` }} />
                                    </span>
                                    <span className="forge-grid-progress-label">{pct}%</span>
                                  </span>
                                )
                              })()
                            ) : meta?.type === 'timestamp' && typeof rawVal === 'number' ? (
                              <span style={{ fontFamily: 'var(--forge-font-mono)', fontSize: 12 }}>
                                {new Date(rawVal).toISOString().replace('T', ' ').slice(0, 19)}
                              </span>
                            ) : meta ? (
                              formatCellText(rawVal, meta)
                            ) : (
                              String(rawVal ?? '')
                            )}
                          </td>
                        )
                      })}
                    </tr>
                    {isExpanded && canExpand && (
                      <tr>
                        <td colSpan={Math.max(1, totalColSpan)} className="forge-grid-expanded">
                          {props.expandableViewPath ? (
                            <div style={{ height: 120 }}>
                              <EmbeddedPerspectiveView
                                store={store}
                                viewPath={props.expandableViewPath}
                                viewParams={row.original}
                                slotId={`grid-row-${row.id}`}
                              />
                            </div>
                          ) : (
                            <div
                              className="forge-grid-detail-grid"
                              data-testid={`forge-grid-detail-${row.id}`}
                            >
                              {detailColumns.map((dCol) => {
                                const val = formatCellText(getCellRawValue(row.original, dCol), dCol)
                                return (
                                  <div key={dCol.id} className="forge-grid-detail-item">
                                    <span className="forge-grid-detail-label">{dCol.header}</span>
                                    <span className="forge-grid-detail-value">{val || '—'}</span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })
            )}
          </tbody>
          {hasFooterSummary && filteredRows.length > 0 && (
            <tfoot className="forge-grid-tfoot" data-testid="forge-grid-summary-footer">
              <tr>
                {canExpand && <td className="forge-grid-td" />}
                {props.selectable && <td className="forge-grid-td" />}
                {visibleColSpecs.map((col, idx) => (
                  <td
                    key={col.id}
                    className={`forge-grid-td ${col.type === 'number' ? 'is-num' : ''}`}
                    style={{ textAlign: col.align ?? (col.type === 'number' ? 'right' : 'left') }}
                  >
                    {col.summary
                      ? computeFooterSummary(
                          filteredRows.map((r) => r.original),
                          col,
                        )
                      : idx === 0
                        ? 'Total'
                        : ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="forge-grid-footer">
        <span>
          {filteredRows.length} of {data.length} rows
          {Object.keys(colFilters).length > 0
            ? ` · ${Object.keys(colFilters).length} column filter${Object.keys(colFilters).length > 1 ? 's' : ''}`
            : ''}
        </span>
        {props.selectable && <span>{selectedCount} selected</span>}
      </div>

      {/* Floating Excel-style Column Filter Popover */}
      {openFilter && openFilterColumn && (
        <ColumnFilterPopover
          column={openFilterColumn}
          rows={openFilterRows}
          anchorRect={openFilter.rect}
          currentFilter={colFilters[openFilterColumn.id]}
          onApply={(next) => applyColumnFilter(openFilterColumn.id, next)}
          onClose={() => setOpenFilter(null)}
        />
      )}
    </div>
  )
}

export class DataGridMeta implements ComponentMeta {
  getComponentType(): string {
    return DATA_GRID_COMPONENT_TYPE
  }

  getViewComponent(): PComponent {
    return DataGridComponent as PComponent
  }

  getDefaultSize(): { width: number; height: number } {
    return { width: 780, height: 380 }
  }

  createDelegate(component: AbstractUIElementStore): ComponentStoreDelegate {
    return new ForgeBridgeDelegate(component)
  }

  getPropsReducer(tree: PropertyTree): DataGridProps {
    return {
      columns: (tree.readArray('columns', []) as unknown as GridColumnSpec[]) ?? [],
      rows: (tree.readArray('rows', []) as unknown as Record<string, unknown>[]) ?? [],
      rowIdKey: tree.readString('rowIdKey', 'id'),
      searchable: tree.readBoolean('searchable', true),
      selectable: tree.readBoolean('selectable', true),
      multiSelect: tree.readBoolean('multiSelect', true),
      striped: tree.readBoolean('striped', true),
      dense: tree.readBoolean('dense', false),
      showColumnToggle: tree.readBoolean('showColumnToggle', true),
      showExportCsv: tree.readBoolean('showExportCsv', true),
      showExportExcel: tree.readBoolean('showExportExcel', false),
      showExportPdf: tree.readBoolean('showExportPdf', false),
      exportFileName: tree.readString('exportFileName', 'export'),
      exportTitle: tree.readString('exportTitle', 'Data Export'),
      filterable: tree.readBoolean('filterable', true),
      responsiveCollapse: tree.readBoolean('responsiveCollapse', false),
      detailFields: (tree.readArray('detailFields', []) as unknown as string[]) ?? [],
      quickFilter: (tree.read('quickFilter', null) as GridQuickFilterSpec | null) ?? null,
      rowActions: (tree.readArray('rowActions', []) as unknown as GridRowActionSpec[]) ?? [],
      selectionHint: tree.readString('selectionHint', 'Select a row to act on it'),
      expandableViewPath: tree.readString('expandableViewPath', ''),
      rowHeight: tree.readNumber('rowHeight', 38),
    }
  }
}
