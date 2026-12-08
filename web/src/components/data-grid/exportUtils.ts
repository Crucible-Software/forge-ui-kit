export interface GridColumnSpec {
  id: string
  header: string
  accessorKey?: string
  width?: number
  minWidth?: number
  priority?: number
  sortable?: boolean
  filterable?: boolean
  editable?: boolean
  pinned?: 'left' | 'none'
  align?: 'left' | 'center' | 'right'
  type?: 'text' | 'number' | 'badge' | 'status' | 'progress' | 'timestamp'
  decimals?: number
  unit?: string
  summary?: 'sum' | 'avg' | 'min' | 'max' | 'count' | ''
  statusColors?: Record<string, string>
}

export type FilterOperator =
  | 'in'
  | 'contains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'isEmpty'
  | 'isNotEmpty'

export interface ColumnFilterState {
  operator: FilterOperator
  values?: string[]
  value?: string
}

export function getCellRawValue(row: Record<string, unknown>, col: GridColumnSpec): unknown {
  return row[col.accessorKey || col.id]
}

export function formatCellText(raw: unknown, col: GridColumnSpec): string {
  if (raw === null || raw === undefined || raw === '') return ''
  if (col.type === 'timestamp' && typeof raw === 'number') {
    return new Date(raw).toISOString().replace('T', ' ').slice(0, 19)
  }
  if (col.type === 'number' && typeof raw === 'number' && Number.isFinite(raw)) {
    const formatted =
      typeof col.decimals === 'number'
        ? raw.toLocaleString(undefined, {
            minimumFractionDigits: col.decimals,
            maximumFractionDigits: col.decimals,
          })
        : raw.toLocaleString()
    return col.unit ? `${formatted} ${col.unit}` : formatted
  }
  if (col.type === 'progress' && typeof raw === 'number' && Number.isFinite(raw)) {
    const pct = raw <= 1 && raw >= 0 ? Math.round(raw * 100) : Math.round(raw)
    return `${pct}%`
  }
  return String(raw)
}

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase())
    .trim()
}

export function inferColumnsFromRows(rows: Record<string, unknown>[]): GridColumnSpec[] {
  if (!rows.length) return []
  const keys = Object.keys(rows[0]).filter((k) => !k.startsWith('_'))
  return keys.map((key, idx) => {
    const sample = rows.find((r) => r[key] !== null && r[key] !== undefined)?.[key]
    const lower = key.toLowerCase()
    let type: GridColumnSpec['type'] = 'text'
    let align: GridColumnSpec['align'] = 'left'
    if (lower.includes('status') || lower.includes('state')) {
      type = 'status'
    } else if (typeof sample === 'number') {
      type = 'number'
      align = 'right'
    }
    return {
      id: key,
      accessorKey: key,
      header: humanizeKey(key),
      type,
      align,
      sortable: true,
      filterable: true,
      priority: idx + 1,
    }
  })
}

export function evaluateColumnFilter(rawVal: unknown, filter: ColumnFilterState | undefined): boolean {
  if (!filter) return true
  const str = rawVal === null || rawVal === undefined ? '' : String(rawVal)
  const lower = str.toLowerCase()
  const needle = (filter.value ?? '').trim().toLowerCase()

  switch (filter.operator) {
    case 'in': {
      if (!filter.values) return true
      return filter.values.includes(str)
    }
    case 'contains':
      return !needle || lower.includes(needle)
    case 'equals':
      return !needle || lower === needle
    case 'notEquals':
      return !needle || lower !== needle
    case 'startsWith':
      return !needle || lower.startsWith(needle)
    case 'isEmpty':
      return str.trim() === ''
    case 'isNotEmpty':
      return str.trim() !== ''
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (filter.value === undefined || filter.value === '') return true
      const a = Number(rawVal)
      const b = Number(filter.value)
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false
      if (filter.operator === 'gt') return a > b
      if (filter.operator === 'gte') return a >= b
      if (filter.operator === 'lt') return a < b
      return a <= b
    }
    default:
      return true
  }
}

export function computeDistinctValueCounts(
  rows: Record<string, unknown>[],
  col: GridColumnSpec,
): Array<{ value: string; count: number }> {
  const counts = new Map<string, number>()
  for (const row of rows) {
    const raw = getCellRawValue(row, col)
    const key = raw === null || raw === undefined ? '' : String(raw)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true }))
}

export function computeFooterSummary(
  rows: Record<string, unknown>[],
  col: GridColumnSpec,
): string {
  if (!col.summary) return ''
  if (col.summary === 'count') return `${rows.length.toLocaleString()}`
  const nums = rows
    .map((r) => Number(getCellRawValue(r, col)))
    .filter((n) => Number.isFinite(n))
  if (nums.length === 0) return '—'
  let val = 0
  if (col.summary === 'sum') val = nums.reduce((a, b) => a + b, 0)
  else if (col.summary === 'avg') val = nums.reduce((a, b) => a + b, 0) / nums.length
  else if (col.summary === 'min') val = Math.min(...nums)
  else if (col.summary === 'max') val = Math.max(...nums)
  const formatted =
    typeof col.decimals === 'number'
      ? val.toLocaleString(undefined, {
          minimumFractionDigits: col.decimals,
          maximumFractionDigits: col.decimals,
        })
      : Number.isInteger(val)
        ? val.toLocaleString()
        : val.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return col.unit ? `${formatted} ${col.unit}` : formatted
}

export function exportRowsToCsv(columns: GridColumnSpec[], rows: Record<string, unknown>[]): string {
  const escape = (val: unknown) => {
    const s = val === null || val === undefined ? '' : String(val)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const header = columns.map((c) => escape(c.header)).join(',')
  const body = rows.map((r) => columns.map((c) => escape(getCellRawValue(r, c))).join(','))
  return [header, ...body].join('\n')
}

/* ============================================================================
 * Zero-dependency OOXML (.xlsx) generator (CRC32 + uncompressed ZIP STORE)
 * Produces standards-compliant Excel workbooks that open natively in Excel,
 * LibreOffice Calc, and Google Sheets with zero external runtime dependencies.
 * ============================================================================ */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i += 1) {
    let c = i
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    t[i] = c >>> 0
  }
  return t
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function colIndexToLetters(idx: number): string {
  let n = idx + 1
  let out = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    out = String.fromCharCode(65 + rem) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

function buildZipStore(entries: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const enc = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name)
    const crc = crc32(entry.data)
    const size = entry.data.length

    const localHeader = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(localHeader.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0, true)
    lv.setUint16(8, 0, true) // STORE
    lv.setUint16(10, 0, true)
    lv.setUint16(12, 0, true)
    lv.setUint32(14, crc, true)
    lv.setUint32(18, size, true)
    lv.setUint32(22, size, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    localHeader.set(nameBytes, 30)

    const centralHeader = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(centralHeader.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, size, true)
    cv.setUint32(24, size, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    centralHeader.set(nameBytes, 46)

    localParts.push(localHeader, entry.data)
    centralParts.push(centralHeader)
    offset += localHeader.length + size
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0)
  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)
  ev.setUint16(20, 0, true)

  const totalLen = offset + centralSize + eocd.length
  const out = new Uint8Array(totalLen)
  let pos = 0
  for (const part of [...localParts, ...centralParts, eocd]) {
    out.set(part, pos)
    pos += part.length
  }
  return out
}

export function exportRowsToXlsx(
  columns: GridColumnSpec[],
  rows: Record<string, unknown>[],
  sheetName = 'Data',
): Uint8Array {
  const safeSheet = sheetName.replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Data'
  const sheetRows: string[] = []

  // Header row (style s="1" bold)
  const headerCells = columns
    .map((col, cIdx) => {
      const ref = `${colIndexToLetters(cIdx)}1`
      return `<c r="${ref}" t="inlineStr" s="1"><is><t>${xmlEscape(col.header)}</t></is></c>`
    })
    .join('')
  sheetRows.push(`<row r="1">${headerCells}</row>`)

  // Data rows
  rows.forEach((row, rIdx) => {
    const rowNum = rIdx + 2
    const cells = columns
      .map((col, cIdx) => {
        const ref = `${colIndexToLetters(cIdx)}${rowNum}`
        const raw = getCellRawValue(row, col)
        if (raw === null || raw === undefined || raw === '') return ''
        if (typeof raw === 'number' && Number.isFinite(raw) && col.type !== 'timestamp') {
          return `<c r="${ref}"><v>${raw}</v></c>`
        }
        const text = formatCellText(raw, col)
        return `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(text)}</t></is></c>`
      })
      .filter(Boolean)
      .join('')
    sheetRows.push(`<row r="${rowNum}">${cells}</row>`)
  })

  const enc = new TextEncoder()
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`

  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="${xmlEscape(safeSheet)}" sheetId="1" r:id="rId1"/></sheets>
</workbook>`

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>
</styleSheet>`

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetRows.join('')}</sheetData>
</worksheet>`

  return buildZipStore([
    { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
    { name: '_rels/.rels', data: enc.encode(rels) },
    { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(wbRels) },
    { name: 'xl/workbook.xml', data: enc.encode(workbook) },
    { name: 'xl/styles.xml', data: enc.encode(styles) },
    { name: 'xl/worksheets/sheet1.xml', data: enc.encode(sheetXml) },
  ])
}

/* ============================================================================
 * Zero-dependency Landscape PDF 1.4 Table Exporter
 * Generates a crisp multi-page printable PDF without external dependencies.
 * ============================================================================ */

function pdfEscape(s: string): string {
  return s
    .replace(/[^\x20-\x7e]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

export function exportRowsToPdf(
  columns: GridColumnSpec[],
  rows: Record<string, unknown>[],
  title = 'Data Export',
): Uint8Array {
  const pageW = 792 // Letter landscape
  const pageH = 612
  const margin = 36
  const usableW = pageW - margin * 2
  const colW = columns.length > 0 ? usableW / columns.length : usableW
  const rowH = 18
  const rowsPerPage = Math.max(1, Math.floor((pageH - margin * 2 - 54) / rowH))
  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage))
  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC'

  const pageStreams: string[] = []
  for (let p = 0; p < totalPages; p += 1) {
    const slice = rows.slice(p * rowsPerPage, (p + 1) * rowsPerPage)
    const cmds: string[] = []
    // Title + timestamp
    cmds.push('0.06 0.09 0.16 rg')
    cmds.push(`BT /F2 13 Tf ${margin} ${pageH - margin - 4} Td (${pdfEscape(title)}) Tj ET`)
    cmds.push('0.39 0.45 0.55 rg')
    cmds.push(
      `BT /F1 8 Tf ${pageW - margin - 180} ${pageH - margin - 4} Td (${pdfEscape(`${stamp} · Page ${p + 1}/${totalPages}`)}) Tj ET`,
    )

    // Table header bar
    const headerTop = pageH - margin - 28
    cmds.push('0.94 0.96 0.98 rg')
    cmds.push(`${margin} ${headerTop - rowH} ${usableW} ${rowH} re f`)
    cmds.push('0.06 0.09 0.16 rg')
    const maxChars = Math.max(6, Math.floor((colW - 8) / 4.8))
    columns.forEach((col, cIdx) => {
      const x = margin + cIdx * colW + 4
      const txt = col.header.length > maxChars ? `${col.header.slice(0, maxChars - 1)}~` : col.header
      cmds.push(`BT /F2 8.5 Tf ${x.toFixed(1)} ${headerTop - 12} Td (${pdfEscape(txt)}) Tj ET`)
    })

    // Rows
    slice.forEach((row, rIdx) => {
      const yTop = headerTop - rowH * (rIdx + 1)
      if (rIdx % 2 === 1) {
        cmds.push('0.98 0.98 0.99 rg')
        cmds.push(`${margin} ${yTop - rowH} ${usableW} ${rowH} re f`)
      }
      cmds.push('0.12 0.16 0.23 rg')
      columns.forEach((col, cIdx) => {
        const x = margin + cIdx * colW + 4
        const raw = formatCellText(getCellRawValue(row, col), col)
        const txt = raw.length > maxChars ? `${raw.slice(0, maxChars - 1)}~` : raw
        cmds.push(`BT /F1 8 Tf ${x.toFixed(1)} ${yTop - 12} Td (${pdfEscape(txt)}) Tj ET`)
      })
    })
    pageStreams.push(cmds.join('\n'))
  }

  // Assemble PDF objects: 1=Catalog, 2=Pages, 3=Font regular, 4=Font bold, 5..=Page+Content pairs
  const objects: string[] = []
  const pageObjNums: number[] = []
  for (let i = 0; i < pageStreams.length; i += 1) {
    pageObjNums.push(5 + i * 2)
  }
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`,
  )
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n')
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n')

  pageStreams.forEach((stream, i) => {
    const pageNum = 5 + i * 2
    const contentNum = pageNum + 1
    objects.push(
      `${pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentNum} 0 R >>\nendobj\n`,
    )
    objects.push(
      `${contentNum} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    )
  })

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }
  const xrefOffset = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return new TextEncoder().encode(pdf)
}
