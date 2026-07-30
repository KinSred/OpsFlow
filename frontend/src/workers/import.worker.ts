/// <reference lib="webworker" />
import Papa from "papaparse"
import * as XLSX from "xlsx"
import type { SourceType } from "../domain/import/columnInference"
import { inferColumns } from "../domain/import/columnInference"
import { normalizeRecord } from "../domain/import/normalization"
import { runReconciliation } from "../domain/reconciliation/engine"

self.onmessage = async (e: MessageEvent) => {
  const { type } = e.data

  try {
    if (type === "parse_preview") {
      const { file, sourceType } = e.data
      const result = await parsePreview(file, sourceType)
      self.postMessage({ type: "success", data: result, action: "parse_preview" })
    } else if (type === "run_reconciliation") {
      const { internalFile, carrierFile, internalMappings, carrierMappings } = e.data
      const result = await executeReconciliation(internalFile, carrierFile, internalMappings, carrierMappings)
      self.postMessage({ type: "success", data: result, action: "run_reconciliation" })
    }
  } catch (error: any) {
    self.postMessage({ type: "error", error: error.message, action: type })
  }
}

async function parsePreview(file: File, sourceType: SourceType) {
  let columns: string[] = []
  let previewRows: any[] = []
  let sheetNames: string[] = []
  let totalRows = 0

  if (file.name.endsWith(".csv")) {
    const text = await file.text()
    const result = Papa.parse(text, { header: true, skipEmptyLines: true, preview: 50 })
    
    if (result.meta.fields) {
      columns = result.meta.fields
    }
    previewRows = result.data

    // We can't get exact totalRows without full parse, but we do a quick count
    // In real scenario with stream, we count. For demo, we just split.
    const allLines = text.split("\n")
    totalRows = Math.max(0, allLines.length - 1)
  } else if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
    const arrayBuffer = await file.arrayBuffer()
    const workbook = XLSX.read(arrayBuffer, { type: "array" })
    sheetNames = workbook.SheetNames
    const firstSheetName = sheetNames[0]
    const worksheet = workbook.Sheets[firstSheetName]
    
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
    
    if (jsonData.length > 0) {
      columns = (jsonData[0] as string[]).map(String)
      const dataRows = jsonData.slice(1).filter((row: any) => row.length > 0)
      totalRows = dataRows.length
      
      // Map back to object for preview
      previewRows = dataRows.slice(0, 50).map((row: any) => {
        const obj: any = {}
        columns.forEach((col, idx) => {
          obj[col] = row[idx]
        })
        return obj
      })
    }
  } else {
    throw new Error("Unsupported file format")
  }

  const inferences = inferColumns(columns, previewRows, sourceType)

  return {
    metadata: {
      filename: file.name,
      size: file.size,
      type: file.type,
      sheetNames: sheetNames.length > 0 ? sheetNames : undefined
    },
    preview: {
      columns,
      rows: previewRows,
    },
    schema: {
      inferences
    },
    totalRows
  }
}

async function parseFullFile(file: File): Promise<any[]> {
  if (file.name.endsWith(".csv")) {
    const text = await file.text()
    const result = Papa.parse(text, { header: true, skipEmptyLines: true })
    return result.data
  } else if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
    const arrayBuffer = await file.arrayBuffer()
    const workbook = XLSX.read(arrayBuffer, { type: "array" })
    const firstSheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[firstSheetName]
    
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
    if (jsonData.length > 0) {
      const columns = (jsonData[0] as string[]).map(String)
      const dataRows = jsonData.slice(1).filter((row: any) => row.length > 0)
      return dataRows.map((row: any) => {
        const obj: any = {}
        columns.forEach((col, idx) => {
          obj[col] = row[idx]
        })
        return obj
      })
    }
    return []
  }
  throw new Error("Unsupported file format for full parse")
}

async function executeReconciliation(
  internalFile: File, 
  carrierFile: File, 
  internalMappings: any[], 
  carrierMappings: any[]
) {
  const rawInternal = await parseFullFile(internalFile)
  const rawCarrier = await parseFullFile(carrierFile)
  
  const normInternal = rawInternal.map(row => normalizeRecord(row, internalMappings))
  const normCarrier = rawCarrier.map(row => normalizeRecord(row, carrierMappings))
  
  const reconResult = runReconciliation(normInternal, normCarrier)
  
  return reconResult
}
