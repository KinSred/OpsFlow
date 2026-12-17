import type { SourceType } from "./columnInference"

export type FileMetadata = {
  filename: string
  size: number
  type: string
  sheetNames?: string[]
  selectedSheet?: string
  detectedHeaderRowIndex: number
  headerRowIndex: number
  headerConfidence: number
}

export type PreviewData = {
  columns: string[]
  rows: Record<string, unknown>[]
  /** First up to 20 raw rows (0-indexed) as short text previews for manual header-row selection */
  rawTopRows: string[][]
}

export type InferenceReasonCode = "exact_match" | "alias_match" | "no_match"

export type InferenceResult = {
  sourceColumn: string
  inferredField: string | null
  confidence: "high" | "medium" | "low" | "none"
  reasonCode: InferenceReasonCode
  reason: string
  sampleValues: unknown[]
}

export type SchemaPreview = {
  inferences: InferenceResult[]
}

export type ParseResult = {
  metadata: FileMetadata
  preview: PreviewData
  schema: SchemaPreview
  totalRows: number
}

export interface ParsePreviewOptions {
  sheetName?: string
  headerRowIndex?: number
}

export interface ImportEngine {
  parsePreview(
    file: File,
    sourceType: SourceType,
    onProgress?: (progress: number) => void,
    options?: ParsePreviewOptions
  ): Promise<ParseResult>

  cancel?(): void
}
