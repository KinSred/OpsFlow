/// <reference lib="webworker" />
import type { SourceType } from "../domain/import/columnInference"
import type { ParsePreviewOptions } from "../domain/import/ImportEngine"
import { parseSpreadsheetFile } from "../domain/import/spreadsheetParser"
import { normalizeRecord, type ColumnMappingInput } from "../domain/import/normalization"
import { DEFAULT_RULE_CONFIG, runReconciliation, type RuleConfig } from "../domain/reconciliation/engine"

export interface WorkerFileReconciliationInput {
  file: File
  mappings: ColumnMappingInput[]
  sheetName?: string
  headerRowIndex?: number
}

self.onmessage = async (e: MessageEvent) => {
  const { type } = e.data

  try {
    if (type === "parse_preview") {
      const { file, sourceType, options } = e.data as {
        file: File
        sourceType: SourceType
        options?: ParsePreviewOptions
      }
      const { parseResult } = await parseSpreadsheetFile(file, sourceType, options)
      self.postMessage({ type: "success", data: parseResult, action: "parse_preview" })
    } else if (type === "run_reconciliation") {
      const { internalInput, carrierInputs, ruleConfig } = e.data as {
        internalInput: WorkerFileReconciliationInput
        carrierInputs: WorkerFileReconciliationInput[]
        ruleConfig?: RuleConfig
      }
      const result = await executeReconciliation(internalInput, carrierInputs, ruleConfig)
      self.postMessage({ type: "success", data: result, action: "run_reconciliation" })
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown worker error"
    self.postMessage({ type: "error", error: message, action: type })
  }
}

async function executeReconciliation(
  internalInput: WorkerFileReconciliationInput,
  carrierInputs: WorkerFileReconciliationInput[],
  ruleConfig: RuleConfig = DEFAULT_RULE_CONFIG
) {
  const { allRows: rawInternal } = await parseSpreadsheetFile(internalInput.file, "internal", {
    sheetName: internalInput.sheetName,
    headerRowIndex: internalInput.headerRowIndex,
  })

  const normInternal = rawInternal.map((row) =>
    normalizeRecord(row, internalInput.mappings, ruleConfig.defaultCarrier)
  )

  const normCarrierMerged: Record<string, unknown>[] = []

  for (const carrierInput of carrierInputs) {
    const { allRows: rawCarrier } = await parseSpreadsheetFile(carrierInput.file, "carrier", {
      sheetName: carrierInput.sheetName,
      headerRowIndex: carrierInput.headerRowIndex,
    })

    for (const row of rawCarrier) {
      const normalized = normalizeRecord(row, carrierInput.mappings, ruleConfig.defaultCarrier)
      normalized.__sourceFile = carrierInput.file.name
      normCarrierMerged.push(normalized)
    }
  }

  return runReconciliation(normInternal, normCarrierMerged, ruleConfig)
}
