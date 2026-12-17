import type { SourceType } from "./columnInference"

export type FileMetadata = {
  filename: string
  size: number
  type: string
  sheetNames?: string[]
}

export type PreviewData = {
  columns: string[]
  rows: Record<string, unknown>[]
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

export interface ImportEngine {
  parsePreview(
    file: File,
    sourceType: SourceType,
    onProgress?: (progress: number) => void
  ): Promise<ParseResult>

  cancel?(): void
}
