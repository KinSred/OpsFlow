import type { ImportEngine, ParsePreviewOptions, ParseResult } from "./ImportEngine"
import type { SourceType } from "./columnInference"
import type { ColumnMappingInput } from "./normalization"
import type { ReconRecord, RuleConfig } from "../reconciliation/engine"

export interface ReconciliationFileInput {
  file: File
  mappings: ColumnMappingInput[]
  sheetName?: string
  headerRowIndex?: number
}

export class ClientImportAdapter implements ImportEngine {
  private worker: Worker | null = null
  private progressTimer: ReturnType<typeof setInterval> | null = null

  async parsePreview(
    file: File,
    sourceType: SourceType,
    onProgress?: (progress: number) => void,
    options?: ParsePreviewOptions
  ): Promise<ParseResult> {
    this.terminate()

    return new Promise((resolve, reject) => {
      this.worker = new Worker(new URL("../../workers/import.worker.ts", import.meta.url), {
        type: "module",
      })

      let p = 10
      onProgress?.(p)
      this.progressTimer = setInterval(() => {
        p = Math.min(90, p + 15)
        onProgress?.(p)
      }, 80)

      const cleanup = () => {
        if (this.progressTimer) {
          clearInterval(this.progressTimer)
          this.progressTimer = null
        }
        this.terminate()
      }

      this.worker.onmessage = (e: MessageEvent) => {
        if (e.data.type === "success" && e.data.action === "parse_preview") {
          onProgress?.(100)
          const data = e.data.data as ParseResult
          cleanup()
          resolve(data)
        } else if (e.data.type === "error" && e.data.action === "parse_preview") {
          const message = String(e.data.error || "Failed to parse file")
          cleanup()
          reject(new Error(message))
        }
      }

      this.worker.onerror = (err) => {
        cleanup()
        reject(new Error(err.message || "Worker error"))
      }

      this.worker.postMessage({ type: "parse_preview", file, sourceType, options })
    })
  }

  async runReconciliation(
    internalInput: ReconciliationFileInput,
    carrierInputs: ReconciliationFileInput[],
    ruleConfig?: RuleConfig
  ): Promise<ReconRecord[]> {
    this.terminate()

    return new Promise((resolve, reject) => {
      this.worker = new Worker(new URL("../../workers/import.worker.ts", import.meta.url), {
        type: "module",
      })

      this.worker.onmessage = (e: MessageEvent) => {
        if (e.data.type === "success" && e.data.action === "run_reconciliation") {
          const data = e.data.data as ReconRecord[]
          this.terminate()
          resolve(data)
        } else if (e.data.type === "error" && e.data.action === "run_reconciliation") {
          const message = String(e.data.error || "Reconciliation failed")
          this.terminate()
          reject(new Error(message))
        }
      }

      this.worker.onerror = (err) => {
        this.terminate()
        reject(new Error(err.message || "Worker error"))
      }

      this.worker.postMessage({
        type: "run_reconciliation",
        internalInput,
        carrierInputs,
        ruleConfig,
      })
    })
  }

  cancel(): void {
    if (this.progressTimer) {
      clearInterval(this.progressTimer)
      this.progressTimer = null
    }
    this.terminate()
  }

  private terminate() {
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
  }
}
