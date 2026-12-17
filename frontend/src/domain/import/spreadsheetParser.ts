import Papa from "papaparse"
import type ExcelJSType from "exceljs"
import { detectHeaderRow, inferColumns, type SourceType } from "./columnInference"
import type { ParsePreviewOptions, ParseResult } from "./ImportEngine"

export const LEGACY_XLS_ERROR_CODE = "LEGACY_XLS_UNSUPPORTED"

export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

export function cleanHeader(header: unknown): string {
  return stripBom(String(header ?? "")).replace(/\s+/g, " ").trim()
}

export async function loadExcelJs(): Promise<typeof ExcelJSType> {
  const mod = await import("exceljs")
  const candidate = (mod as unknown as { default?: typeof ExcelJSType }).default ?? mod
  if (candidate && typeof candidate.Workbook === "function") {
    return candidate
  }
  return mod
}

/**
 * Unwraps ExcelJS rich text, formula results, hyperlinks, and error objects
 * into primitive JS values (string | number | boolean | Date | "").
 */
export function unwrapExcelCellValue(value: unknown): unknown {
  if (value === null || value === undefined) return ""
  if (value instanceof Date) return value
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>
    if (Array.isArray(obj.richText)) {
      return obj.richText
        .map((part) => (part && typeof part === "object" && "text" in part ? String((part as { text?: unknown }).text ?? "") : ""))
        .join("")
    }
    if ("result" in obj) {
      return unwrapExcelCellValue(obj.result)
    }
    if ("text" in obj && typeof obj.text === "string") {
      return obj.text
    }
    if ("error" in obj) {
      return ""
    }
  }
  return String(value)
}

export function isNonEmptyRow(row: unknown[]): boolean {
  return row.some((cell) => {
    if (cell === null || cell === undefined) return false
    if (cell instanceof Date) return true
    return String(cell).trim() !== ""
  })
}

export function parseCsvToMatrix(rawText: string): unknown[][] {
  const cleaned = stripBom(rawText)
  const parsed = Papa.parse<string[]>(cleaned, {
    header: false,
    skipEmptyLines: false,
  })
  const rows = parsed.data as unknown[][]
  // Trim trailing completely empty rows while preserving top row indices
  let end = rows.length
  while (end > 0 && !isNonEmptyRow(rows[end - 1] ?? [])) {
    end--
  }
  return rows.slice(0, end)
}

export async function parseXlsxBufferToMatrix(
  buffer: ArrayBuffer,
  requestedSheetName?: string
): Promise<{ sheetNames: string[]; selectedSheet: string; matrix: unknown[][] }> {
  const ExcelJS = await loadExcelJs()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const sheetNames = workbook.worksheets.map((ws) => ws.name)
  if (sheetNames.length === 0) {
    throw new Error("Workbook contains no worksheets")
  }

  const selectedSheet =
    requestedSheetName && sheetNames.includes(requestedSheetName)
      ? requestedSheetName
      : sheetNames[0]

  const worksheet = workbook.getWorksheet(selectedSheet)
  if (!worksheet) {
    throw new Error(`Worksheet "${selectedSheet}" not found`)
  }

  const matrix: unknown[][] = []
  const rowCount = worksheet.rowCount
  const baseColCount = worksheet.columnCount

  for (let r = 1; r <= rowCount; r++) {
    const row = worksheet.getRow(r)
    const colCount = Math.max(baseColCount, row.cellCount)
    const values: unknown[] = []
    for (let c = 1; c <= colCount; c++) {
      values.push(unwrapExcelCellValue(row.getCell(c).value))
    }
    matrix.push(values)
  }

  // Trim trailing empty rows while keeping top indices exact
  let end = matrix.length
  while (end > 0 && !isNonEmptyRow(matrix[end - 1] ?? [])) {
    end--
  }

  return {
    sheetNames,
    selectedSheet,
    matrix: matrix.slice(0, end),
  }
}

export interface ExtractedTable {
  columns: string[]
  rows: Record<string, unknown>[]
  detectedHeaderRowIndex: number
  headerRowIndex: number
  headerConfidence: number
  rawTopRows: string[][]
}

export function extractTableFromMatrix(
  matrix: unknown[][],
  sourceType: SourceType,
  requestedHeaderRowIndex?: number
): ExtractedTable {
  const rawTopRows = matrix.slice(0, 20).map((row) =>
    (Array.isArray(row) ? row : []).map((cell) => {
      if (cell === null || cell === undefined) return ""
      if (cell instanceof Date) return cell.toISOString().slice(0, 10)
      return String(cell).trim()
    })
  )

  if (matrix.length === 0) {
    return {
      columns: [],
      rows: [],
      detectedHeaderRowIndex: 0,
      headerRowIndex: 0,
      headerConfidence: 0,
      rawTopRows: [],
    }
  }

  const detected = detectHeaderRow(matrix, sourceType)
  const clampedRequested =
    typeof requestedHeaderRowIndex === "number" && Number.isInteger(requestedHeaderRowIndex)
      ? Math.max(0, Math.min(matrix.length - 1, requestedHeaderRowIndex))
      : detected.headerRowIndex

  const headerRaw = matrix[clampedRequested] ?? []
  const rawHeaders = headerRaw.map((h) => cleanHeader(h))

  // Ensure duplicate non-empty headers get disambiguated cleanly
  const seenCount = new Map<string, number>()
  const columnAtIndex = rawHeaders.map((name) => {
    if (!name) return ""
    const prev = seenCount.get(name) ?? 0
    seenCount.set(name, prev + 1)
    return prev === 0 ? name : `${name} (${prev + 1})`
  })

  const columns = columnAtIndex.filter(Boolean)
  const dataSlice = matrix.slice(clampedRequested + 1).filter((row) => Array.isArray(row) && isNonEmptyRow(row))

  const rows: Record<string, unknown>[] = dataSlice.map((row) => {
    const obj: Record<string, unknown> = {}
    columnAtIndex.forEach((col, idx) => {
      if (col) {
        obj[col] = row[idx]
      }
    })
    return obj
  })

  return {
    columns,
    rows,
    detectedHeaderRowIndex: detected.headerRowIndex,
    headerRowIndex: clampedRequested,
    headerConfidence: detected.confidence,
    rawTopRows,
  }
}

export function assertSupportedSpreadsheetName(filename: string): "csv" | "xlsx" {
  const lower = filename.toLowerCase()
  if (lower.endsWith(".csv")) return "csv"
  if (lower.endsWith(".xlsx")) return "xlsx"
  if (lower.endsWith(".xls")) {
    throw new Error(LEGACY_XLS_ERROR_CODE)
  }
  throw new Error("Unsupported file format. Please upload .xlsx or .csv.")
}

export async function parseSpreadsheetFile(
  file: { name: string; size: number; type?: string; text: () => Promise<string>; arrayBuffer: () => Promise<ArrayBuffer> },
  sourceType: SourceType,
  options?: ParsePreviewOptions
): Promise<{ parseResult: ParseResult; allRows: Record<string, unknown>[] }> {
  const kind = assertSupportedSpreadsheetName(file.name)

  let sheetNames: string[] | undefined
  let selectedSheet: string | undefined
  let matrix: unknown[][] = []

  if (kind === "csv") {
    const text = await file.text()
    matrix = parseCsvToMatrix(text)
  } else {
    const buffer = await file.arrayBuffer()
    const parsed = await parseXlsxBufferToMatrix(buffer, options?.sheetName)
    sheetNames = parsed.sheetNames
    selectedSheet = parsed.selectedSheet
    matrix = parsed.matrix
  }

  const extracted = extractTableFromMatrix(matrix, sourceType, options?.headerRowIndex)
  const previewRows = extracted.rows.slice(0, 50)
  const inferences = inferColumns(extracted.columns, previewRows, sourceType)

  return {
    parseResult: {
      metadata: {
        filename: file.name,
        size: file.size,
        type: file.type ?? "",
        sheetNames,
        selectedSheet,
        detectedHeaderRowIndex: extracted.detectedHeaderRowIndex,
        headerRowIndex: extracted.headerRowIndex,
        headerConfidence: extracted.headerConfidence,
      },
      preview: {
        columns: extracted.columns,
        rows: previewRows,
        rawTopRows: extracted.rawTopRows,
      },
      schema: {
        inferences,
      },
      totalRows: extracted.rows.length,
    },
    allRows: extracted.rows,
  }
}
