import type { SourceType } from "./columnInference"

export type FileMetadata = {
  filename: string
  size: number
  type: string
  sheetNames?: string[]
}

export type PreviewData = {
  columns: string[]
  rows: Record<string, any>[]
}

export type InferenceResult = {
  sourceColumn: string
  inferredField: string | null
  confidence: "high" | "medium" | "low" | "none"
  reason: string
  sampleValues: any[]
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
  /**
   * Initializes the parsing process and returns a preview of the data
   * and column inference.
   */
  parsePreview(
    file: File, 
    sourceType: SourceType,
    onProgress?: (progress: number) => void
  ): Promise<ParseResult>

  /**
   * Cancels any ongoing operation if supported.
   */
  cancel?(): void
}
