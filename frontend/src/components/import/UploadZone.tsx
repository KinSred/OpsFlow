import { useRef, useState } from "react"
import { UploadCloud, FileSpreadsheet, FileText, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "../ui/button"
import { Progress } from "../ui/progress"
import { cn } from "@/lib/utils"
import { useI18n } from "@/i18n/useI18n"

interface UploadZoneProps {
  id: string
  title: string
  description: string
  file: File | null
  isProcessing: boolean
  progress: number
  error: string | null
  onFileSelect: (file: File) => void
  onReset: () => void
  onValidationError?: (message: string) => void
}

const MAX_FILE_BYTES = 15 * 1024 * 1024

export function UploadZone({
  id,
  title,
  description,
  file,
  isProcessing,
  progress,
  error,
  onFileSelect,
  onReset,
  onValidationError,
}: UploadZoneProps) {
  const { t } = useI18n()
  const [isDragging, setIsDragging] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const activeError = error || localError

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const validateAndSetFile = (selectedFile: File) => {
    setLocalError(null)
    if (selectedFile.size > MAX_FILE_BYTES) {
      setLocalError(t.wizard.fileTooLargeError)
      onValidationError?.(t.wizard.fileTooLargeError)
      return
    }
    const ext = selectedFile.name.split(".").pop()?.toLowerCase() ?? ""
    if (!["csv", "xlsx", "xls"].includes(ext)) {
      setLocalError(t.wizard.unsupportedFormatError)
      onValidationError?.(t.wizard.unsupportedFormatError)
      return
    }
    onFileSelect(selectedFile)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0])
      e.target.value = ""
    }
  }

  if (file) {
    const isError = activeError !== null
    const isSuccess = !isProcessing && !isError && progress === 100

    return (
      <div
        className={cn(
          "rounded-xl border p-4 bg-card space-y-4 transition-colors duration-150",
          isError ? "border-red-300" : isSuccess ? "border-emerald-300" : "border-border"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-muted-foreground">{title}</div>
            <div className="mt-1.5 flex items-center gap-2.5 min-w-0">
              <div
                className={cn(
                  "p-2 rounded-lg shrink-0",
                  isError
                    ? "bg-red-50 text-red-700"
                    : isSuccess
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {file.name.toLowerCase().endsWith(".csv") ? (
                  <FileText className="w-4 h-4" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate" title={file.name}>
                  {file.name}
                </p>
                <p className="text-xs text-muted-foreground font-mono-code">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLocalError(null)
              onReset()
            }}
            disabled={isProcessing}
          >
            {t.wizard.changeFile}
          </Button>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">
              {isError
                ? t.wizard.parseFailed
                : isSuccess
                  ? t.wizard.parsedReady
                  : t.wizard.parsingStatus}
            </span>
            <span
              className={cn(
                "font-mono-code font-medium",
                isError ? "text-destructive" : isSuccess ? "text-success" : "text-muted-foreground"
              )}
            >
              {progress}%
            </span>
          </div>
          <Progress value={progress} />
        </div>

        {isError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{activeError}</span>
          </div>
        )}

        {isSuccess && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.wizard.parsedReady}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="space-y-0.5">
        <label htmlFor={id} className="text-sm font-semibold text-foreground block">
          {title}
        </label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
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
        <input
          id={id}
          type="file"
          ref={inputRef}
          className="hidden"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onChange={handleFileChange}
        />

        <div className="mx-auto w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
          <UploadCloud className="w-5 h-5" />
        </div>

        <div className="text-sm font-medium text-foreground">{t.wizard.dropzoneTitle}</div>
        <p className="text-xs text-muted-foreground mt-1">{t.wizard.dropzoneSubtitle}</p>

        <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[11px] font-mono-code text-muted-foreground">
          <span className="px-2 py-0.5 rounded bg-secondary text-secondary-foreground">.XLSX</span>
          <span className="px-2 py-0.5 rounded bg-secondary text-secondary-foreground">.XLS</span>
          <span className="px-2 py-0.5 rounded bg-secondary text-secondary-foreground">.CSV</span>
        </div>
      </div>

      {activeError && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{activeError}</span>
        </div>
      )}
    </div>
  )
}
