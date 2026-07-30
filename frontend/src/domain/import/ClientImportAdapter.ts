import type { ImportEngine, ParseResult } from "./ImportEngine"
import type { SourceType } from "./columnInference"

export class ClientImportAdapter implements ImportEngine {
  private worker: Worker | null = null

  async parsePreview(file: File, sourceType: SourceType, onProgress?: (progress: number) => void): Promise<ParseResult> {
    return new Promise((resolve, reject) => {
      this.worker = new Worker(new URL("../../workers/import.worker.ts", import.meta.url), {
        type: "module",
      })

      this.worker.onmessage = (e) => {
        if (e.data.type === "success" && e.data.action === "parse_preview") {
          resolve(e.data.data)
          this.terminate()
        } else if (e.data.type === "error" && e.data.action === "parse_preview") {
          reject(new Error(e.data.error))
          this.terminate()
        }
      }

      this.worker.onerror = (err) => {
        reject(new Error(err.message))
        this.terminate()
      }

      // Mock progress since worker can't stream progress easily in this demo
      let p = 0
      const interval = setInterval(() => {
        p += 10
        if (p > 90) clearInterval(interval)
        if (onProgress) onProgress(p)
      }, 100)

      this.worker.postMessage({ type: "parse_preview", file, sourceType })
    })
  }

  async runReconciliation(
    internalFile: File,
    carrierFile: File,
    internalMappings: any[],
    carrierMappings: any[]
  ): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.worker = new Worker(new URL("../../workers/import.worker.ts", import.meta.url), {
        type: "module",
      })

      this.worker.onmessage = (e) => {
        if (e.data.type === "success" && e.data.action === "run_reconciliation") {
          resolve(e.data.data)
          this.terminate()
        } else if (e.data.type === "error" && e.data.action === "run_reconciliation") {
          reject(new Error(e.data.error))
          this.terminate()
        }
      }

      this.worker.onerror = (err) => {
        reject(new Error(err.message))
        this.terminate()
      }

      this.worker.postMessage({
        type: "run_reconciliation",
        internalFile,
        carrierFile,
        internalMappings,
        carrierMappings
      })
    })
  }

  cancel(): void {
    this.terminate()
  }

  private terminate() {
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
  }
}
