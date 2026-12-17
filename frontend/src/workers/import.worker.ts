/// <reference lib="webworker" />
import Papa from "papaparse"
import * as XLSX from "xlsx"
import type { SourceType } from "../domain/import/columnInference"
import { inferColumns } from "../domain/import/columnInference"
import { normalizeRecord, type ColumnMappingInput } from "../domain/import/normalization"
import { DEFAULT_RULE_CONFIG, runReconciliation, type RuleConfig } from "../domain/reconciliation/engine"

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function cleanHeader(header: string): string {
  return stripBom(String(header ?? "")).trim()
}

self.onmessage = async (e: MessageEvent) => {
  const { type } = e.data

  try {
    if (type === "parse_preview") {
      const { file, sourceType } = e.data as { file: File; sourceType: SourceType }
      const result = await parsePreview(file, sourceType)
      self.postMessage({ type: "success", data: result, action: "parse_preview" })
    } else if (type === "run_reconciliation") {
      const { internalFile, carrierFile, internalMappings, carrierMappings, ruleConfig } = e.data as {
        internalFile: File
        carrierFile: File
        internalMappings: ColumnMappingInput[]
        carrierMappings: ColumnMappingInput[]
        ruleConfig?: RuleConfig
      }
      const result = await executeReconciliation(
        internalFile,
        carrierFile,
        internalMappings,
        carrierMappings,
        ruleConfig
      )
      self.postMessage({ type: "success", data: result, action: "run_reconciliation" })
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown worker error"
    self.postMessage({ type: "error", error: message, action: type })
  }
}

async function parsePreview(file: File, sourceType: SourceType) {
  let columns: string[] = []
  let previewRows: Record<string, unknown>[] = []
  let sheetNames: string[] = []
  let totalRows = 0
  const lowerName = file.name.toLowerCase()

  if (lowerName.endsWith(".csv")) {
    const rawText = stripBom(await file.text())
    const fullParsed = Papa.parse<Record<string, unknown>>(rawText, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: cleanHeader,
    })

    columns = (fullParsed.meta.fields ?? []).map(cleanHeader).filter(Boolean)
    totalRows = fullParsed.data.length
    previewRows = fullParsed.data.slice(0, 50)
  } else if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
    const arrayBuffer = await file.arrayBuffer()
    const workbook = XLSX.read(arrayBuffer, { type: "array" })
    sheetNames = workbook.SheetNames
    const firstSheetName = sheetNames[0]
    if (!firstSheetName) {
      throw new Error("Workbook contains no sheets")
    }
    const worksheet = workbook.Sheets[firstSheetName]
    const jsonData = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 })

    if (jsonData.length > 0) {
      const headerRow = jsonData[0] as unknown[]
      columns = headerRow.map((h) => cleanHeader(String(h ?? "")))
      const dataRows = jsonData
        .slice(1)
        .filter((row) => Array.isArray(row) && row.some((cell) => cell !== undefined && cell !== null && String(cell).trim() !== ""))

      totalRows = dataRows.length
      previewRows = dataRows.slice(0, 50).map((row) => {
        const obj: Record<string, unknown> = {}
        columns.forEach((col, idx) => {
          if (col) {
            obj[col] = row[idx]
          }
        })
        return obj
      })
      columns = columns.filter(Boolean)
    }
  } else {
    throw new Error("Unsupported file format. Please upload .csv, .xlsx, or .xls.")
  }

  const inferences = inferColumns(columns, previewRows, sourceType)

  return {
    metadata: {
      filename: file.name,
      size: file.size,
      type: file.type,
      sheetNames: sheetNames.length > 0 ? sheetNames : undefined,
    },
    preview: {
      columns,
      rows: previewRows,
    },
    schema: {
      inferences,
    },
    totalRows,
  }
}

async function parseFullFile(file: File): Promise<Record<string, unknown>[]> {
  const lowerName = file.name.toLowerCase()

  if (lowerName.endsWith(".csv")) {
    const rawText = stripBom(await file.text())
    const result = Papa.parse<Record<string, unknown>>(rawText, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: cleanHeader,
    })
    return result.data
  }

  if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
    const arrayBuffer = await file.arrayBuffer()
    const workbook = XLSX.read(arrayBuffer, { type: "array" })
    const firstSheetName = workbook.SheetNames[0]
    if (!firstSheetName) return []
    const worksheet = workbook.Sheets[firstSheetName]
    const jsonData = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 })

    if (jsonData.length === 0) return []

    const headerRow = jsonData[0] as unknown[]
    const columns = headerRow.map((h) => cleanHeader(String(h ?? "")))
    const dataRows = jsonData
      .slice(1)
      .filter((row) => Array.isArray(row) && row.some((cell) => cell !== undefined && cell !== null && String(cell).trim() !== ""))

    return dataRows.map((row) => {
      const obj: Record<string, unknown> = {}
      columns.forEach((col, idx) => {
        if (col) {
          obj[col] = row[idx]
        }
      })
      return obj
    })
  }

  throw new Error("Unsupported file format for reconciliation")
}

async function executeReconciliation(
  internalFile: File,
  carrierFile: File,
  internalMappings: ColumnMappingInput[],
  carrierMappings: ColumnMappingInput[],
  ruleConfig: RuleConfig = DEFAULT_RULE_CONFIG
) {
  const rawInternal = await parseFullFile(internalFile)
  const rawCarrier = await parseFullFile(carrierFile)

  const normInternal = rawInternal.map((row) =>
    normalizeRecord(row, internalMappings, ruleConfig.defaultCarrier)
  )
  const normCarrier = rawCarrier.map((row) =>
    normalizeRecord(row, carrierMappings, ruleConfig.defaultCarrier)
  )

  return runReconciliation(normInternal, normCarrier, ruleConfig)
}
