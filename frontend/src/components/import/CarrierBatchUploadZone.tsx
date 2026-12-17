import { useRef, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react"
import type { CarrierFileSession } from "@/store/importStore"
import { LEGACY_XLS_ERROR_CODE } from "@/domain/import/spreadsheetParser"
import { Button } from "../ui/button"
import { Progress } from "../ui/progress"
import { cn } from "@/lib/utils"
import { formatTemplate, useI18n } from "@/i18n/useI18n"

interface CarrierBatchUploadZoneProps {
  id: string
  title: string
  description: string
  files: CarrierFileSession[]
  onFilesAdd: (files: File[]) => void
  onFileRemove: (fileId: string) => void
  onValidationError?: (message: string) => void
}

const MAX_FILE_BYTES = 15 * 1024 * 1024

export function CarrierBatchUploadZone({
  id,
  title,
  description,
  files,
  onFilesAdd,
  onFileRemove,
  onValidationError,
}: CarrierBatchUploadZoneProps) {
  const { t } = useI18n()
  const [isDragging, setIsDragging] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const validateAndAddFiles = (fileList: FileList | File[]) => {
    setLocalError(null)
    const valid: File[] = []

    for (const selectedFile of Array.from(fileList)) {
      if (selectedFile.size > MAX_FILE_BYTES) {
        setLocalError(t.wizard.fileTooLargeError)
        onValidationError?.(t.wizard.fileTooLargeError)
        continue
      }
      const ext = selectedFile.name.split(".").pop()?.toLowerCase() ?? ""
      if (ext === "xls") {
        setLocalError(t.wizard.legacyXlsError)
        onValidationError?.(t.wizard.legacyXlsError)
        continue
      }
      if (!["csv", "xlsx"].includes(ext)) {
        setLocalError(t.wizard.unsupportedFormatError)
        onValidationError?.(t.wizard.unsupportedFormatError)
        continue
      }
      valid.push(selectedFile)
    }

    if (valid.length > 0) {
      onFilesAdd(valid)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files)
      e.target.value = ""
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <label htmlFor={id} className="text-sm font-semibold text-foreground block">
            {title}
          </label>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        {files.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="add-carrier-file-btn"
            onClick={() => inputRef.current?.click()}
            className="shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.wizard.addMoreCarrierFiles}
          </Button>
        )}
      </div>

      <input
        id={id}
        type="file"
        multiple
        ref={inputRef}
        className="hidden"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={handleFileChange}
      />

      {files.length === 0 ? (
        <div
          role="button"
          tabIndex={0}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              inputRef.current?.click()
            }
          }}
          className={cn(
            "border-2 border-dashed rounded-xl p-6 text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/20 hover:border-primary/60 hover:bg-muted/40"
          )}
        >
          <div className="mx-auto w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div className="text-sm font-medium text-foreground">{t.wizard.dropzoneTitle}</div>
          <p className="text-xs text-muted-foreground mt-1">{t.wizard.dropzoneSubtitle}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[11px] font-mono-code text-muted-foreground">
            <span className="px-2 py-0.5 rounded bg-secondary text-secondary-foreground">.XLSX</span>
            <span className="px-2 py-0.5 rounded bg-secondary text-secondary-foreground">.CSV</span>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "rounded-xl border p-3.5 bg-card space-y-2.5 transition-colors duration-150",
            isDragging ? "border-primary bg-primary/5" : "border-border"
          )}
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground px-0.5">
            <span className="font-medium text-foreground">
              {formatTemplate(t.wizard.carrierBatchCount, { count: files.length })}
            </span>
          </div>

          <div className="space-y-2">
            {files.map((entry) => {
              const errMsg =
                entry.error === LEGACY_XLS_ERROR_CODE ? t.wizard.legacyXlsError : entry.error
              const isError = errMsg !== null
              const isSuccess = !entry.isProcessing && !isError && entry.progress === 100
              const detectedIdx = entry.parseResult?.metadata.detectedHeaderRowIndex ?? 0

              return (
                <div
                  key={entry.id}
                  data-testid={`carrier-file-card-${entry.file.name}`}
                  className={cn(
                    "rounded-lg border p-3 space-y-2",
                    isError
                      ? "border-red-200 bg-red-50/40"
                      : isSuccess
                        ? "border-emerald-200 bg-emerald-50/30"
                        : "border-border bg-muted/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={cn(
                          "p-1.5 rounded-md shrink-0",
                          isError
                            ? "bg-red-100 text-red-700"
                            : isSuccess
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-muted text-muted-foreground"
                        )}
                      >
                        {entry.file.name.toLowerCase().endsWith(".csv") ? (
                          <FileText className="w-3.5 h-3.5" />
                        ) : (
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate" title={entry.file.name}>
                          {entry.file.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono-code">
                          {(entry.file.size / 1024).toFixed(1)} KB
                          {entry.parseResult
                            ? ` · ${entry.parseResult.totalRows.toLocaleString()} rows`
                            : ""}
                          {entry.parseResult?.metadata.selectedSheet
                            ? ` · ${entry.parseResult.metadata.selectedSheet}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={entry.isProcessing}
                      onClick={() => onFileRemove(entry.id)}
                      aria-label={`${t.wizard.removeFile} ${entry.file.name}`}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-destructive transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {entry.isProcessing && <Progress value={entry.progress} />}

                  {isError && (
                    <div className="text-[11px] text-red-800 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{errMsg}</span>
                    </div>
                  )}

                  {isSuccess && detectedIdx > 0 && (
                    <div className="text-[11px] text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {formatTemplate(t.wizard.headerAutoSkippedNotice, {
                          row: detectedIdx + 1,
                          skipped: detectedIdx,
                        })}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {localError && (
        <div
          data-testid={`${id}-error`}
          className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  )
}
