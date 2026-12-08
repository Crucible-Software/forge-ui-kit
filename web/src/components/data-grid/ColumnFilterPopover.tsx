import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import {
  ColumnFilterState,
  computeDistinctValueCounts,
  FilterOperator,
  GridColumnSpec,
} from './exportUtils'

export interface ColumnFilterPopoverProps {
  column: GridColumnSpec
  rows: Record<string, unknown>[]
  anchorRect: { top: number; left: number; bottom: number; right: number }
  currentFilter?: ColumnFilterState
  onApply: (next: ColumnFilterState | null) => void
  onClose: () => void
}

const TEXT_OPERATORS: Array<{ value: FilterOperator; label: string }> = [
  { value: 'in', label: 'Is one of' },
  { value: 'contains', label: 'Contains' },
  { value: 'equals', label: 'Equals' },
  { value: 'notEquals', label: 'Does not equal' },
  { value: 'startsWith', label: 'Starts with' },
  { value: 'isEmpty', label: 'Is empty' },
  { value: 'isNotEmpty', label: 'Is not empty' },
]

const NUMERIC_OPERATORS: Array<{ value: FilterOperator; label: string }> = [
  { value: 'in', label: 'Is one of' },
  { value: 'equals', label: 'Equals (=)' },
  { value: 'gt', label: 'Greater than (>)' },
  { value: 'gte', label: 'At least (>=)' },
  { value: 'lt', label: 'Less than (<)' },
  { value: 'lte', label: 'At most (<=)' },
  { value: 'isEmpty', label: 'Is empty' },
  { value: 'isNotEmpty', label: 'Is not empty' },
]

export const ColumnFilterPopover: React.FC<ColumnFilterPopoverProps> = ({
  column,
  rows,
  anchorRect,
  currentFilter,
  onApply,
  onClose,
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const distinct = useMemo(() => computeDistinctValueCounts(rows, column), [rows, column])
  const allValues = useMemo(() => distinct.map((d) => d.value), [distinct])

  const [operator, setOperator] = useState<FilterOperator>(currentFilter?.operator ?? 'in')
  const [textValue, setTextValue] = useState(currentFilter?.value ?? '')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSet, setSelectedSet] = useState<Set<string>>(() => {
    if (currentFilter?.operator === 'in' && Array.isArray(currentFilter.values)) {
      return new Set(currentFilter.values)
    }
    return new Set(allValues)
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const onMouseDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onMouseDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onMouseDown)
    }
  }, [onClose])

  const operators = column.type === 'number' || column.type === 'progress' ? NUMERIC_OPERATORS : TEXT_OPERATORS
  const visibleDistinct = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return distinct
    return distinct.filter((d) => (d.value || '(Empty)').toLowerCase().includes(q))
  }, [distinct, searchTerm])

  const allVisibleSelected =
    visibleDistinct.length > 0 && visibleDistinct.every((d) => selectedSet.has(d.value))

  const toggleAllVisible = () => {
    const next = new Set(selectedSet)
    if (allVisibleSelected) {
      visibleDistinct.forEach((d) => next.delete(d.value))
    } else {
      visibleDistinct.forEach((d) => next.add(d.value))
    }
    setSelectedSet(next)
  }

  const toggleValue = (val: string) => {
    const next = new Set(selectedSet)
    if (next.has(val)) next.delete(val)
    else next.add(val)
    setSelectedSet(next)
  }

  const handleApply = () => {
    if (operator === 'in') {
      if (selectedSet.size >= allValues.length) {
        onApply(null)
      } else {
        onApply({ operator: 'in', values: [...selectedSet] })
      }
      return
    }
    if (operator === 'isEmpty' || operator === 'isNotEmpty') {
      onApply({ operator })
      return
    }
    if (!textValue.trim()) {
      onApply(null)
      return
    }
    onApply({ operator, value: textValue.trim() })
  }

  const popWidth = 264
  const left =
    typeof window !== 'undefined'
      ? Math.max(8, Math.min(anchorRect.left, window.innerWidth - popWidth - 12))
      : anchorRect.left
  const top =
    typeof window !== 'undefined'
      ? Math.max(8, Math.min(anchorRect.bottom + 6, window.innerHeight - 360))
      : anchorRect.bottom + 6

  return (
    <div
      ref={popoverRef}
      className="forge-root forge-grid-filter-popover"
      style={{ top, left, width: popWidth }}
      role="dialog"
      aria-label={`Filter ${column.header}`}
      data-testid={`forge-grid-filter-popover-${column.id}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="forge-grid-filter-head">
        <span className="forge-grid-filter-title">Filter {column.header}</span>
        <button
          type="button"
          className="forge-grid-filter-close"
          aria-label="Close filter"
          onClick={onClose}
        >
          <X size={13} />
        </button>
      </div>

      <select
        className="forge-input forge-grid-filter-select"
        aria-label="Filter operator"
        value={operator}
        data-testid="forge-grid-filter-operator"
        onChange={(e) => setOperator(e.target.value as FilterOperator)}
      >
        {operators.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>

      {operator === 'in' ? (
        <>
          <div className="forge-grid-filter-search-wrap">
            <Search size={13} />
            <input
              type="text"
              className="forge-grid-filter-search"
              placeholder="Search values..."
              value={searchTerm}
              data-testid="forge-grid-filter-value-search"
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="forge-grid-filter-list">
            <label className="forge-grid-filter-option is-select-all">
              <span className="forge-grid-filter-opt-left">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  data-testid="forge-grid-filter-select-all"
                  onChange={toggleAllVisible}
                />
                <span>(Select all)</span>
              </span>
              <span className="forge-grid-filter-count">{rows.length}</span>
            </label>
            {visibleDistinct.map((item) => (
              <label
                key={item.value || '__empty__'}
                className="forge-grid-filter-option"
                data-testid={`forge-grid-filter-opt-${item.value || 'empty'}`}
              >
                <span className="forge-grid-filter-opt-left">
                  <input
                    type="checkbox"
                    checked={selectedSet.has(item.value)}
                    onChange={() => toggleValue(item.value)}
                  />
                  <span className="forge-grid-filter-opt-label">{item.value || '(Empty)'}</span>
                </span>
                <span className="forge-grid-filter-count">{item.count}</span>
              </label>
            ))}
          </div>
        </>
      ) : operator !== 'isEmpty' && operator !== 'isNotEmpty' ? (
        <input
          type={column.type === 'number' || column.type === 'progress' ? 'number' : 'text'}
          className="forge-input"
          placeholder="Enter filter value..."
          value={textValue}
          data-testid="forge-grid-filter-text-input"
          onChange={(e) => setTextValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleApply()
          }}
        />
      ) : null}

      <div className="forge-grid-filter-actions">
        <button
          type="button"
          className="forge-btn"
          data-testid="forge-grid-filter-clear"
          onClick={() => onApply(null)}
        >
          Clear
        </button>
        <button
          type="button"
          className="forge-btn forge-btn-primary"
          data-testid="forge-grid-filter-apply"
          onClick={handleApply}
        >
          Apply
        </button>
      </div>
    </div>
  )
}
