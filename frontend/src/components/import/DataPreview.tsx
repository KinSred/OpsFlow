import type { ParseResult } from "../../domain/import/ImportEngine"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { FileSpreadsheet, Layers, Rows3 } from "lucide-react"
import { formatTemplate, useI18n } from "@/i18n/useI18n"

interface DataPreviewProps {
  parseResult: ParseResult | null
}

export function DataPreview({ parseResult }: DataPreviewProps) {
  const { t } = useI18n()
  if (!parseResult) return null

  const { metadata, preview, totalRows } = parseResult

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-muted/20">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">{t.wizard.previewFileLabel}</div>
            <div className="text-sm font-medium text-foreground truncate" title={metadata.filename}>
              {metadata.filename}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-muted/20">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">{t.wizard.previewSizeLabel}</div>
            <div className="text-sm font-medium font-mono-code text-foreground">
              {(metadata.size / 1024).toFixed(1)} KB
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-muted/20">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            <Rows3 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground">{t.wizard.previewRowsLabel}</div>
            <div className="text-sm font-medium font-mono-code text-foreground">
              {totalRows.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{t.wizard.previewTitle}</h3>
          <span className="text-xs text-muted-foreground">
            {formatTemplate(t.wizard.previewFirstRows, { count: preview.rows.length })}
          </span>
        </div>

        <div className="border border-border rounded-xl max-h-[340px] overflow-auto bg-card">
          <Table>
            <TableHeader className="sticky top-0 z-10">
              <TableRow>
                {preview.columns.map((col, i) => (
                  <TableHead key={i} className="whitespace-nowrap">
                    {col || `#${i + 1}`}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={Math.max(1, preview.columns.length)}
                    className="text-center h-20 text-xs text-muted-foreground"
                  >
                    {t.wizard.previewNoData}
                  </TableCell>
                </TableRow>
              ) : (
                preview.rows.map((row, rIdx) => (
                  <TableRow key={rIdx}>
                    {preview.columns.map((col, cIdx) => {
                      const val = row[col]
                      const text = val instanceof Date ? val.toISOString().slice(0, 10) : val === null || val === undefined ? "" : String(val)
                      const isEmpty = text.trim() === ""
                      return (
                        <TableCell
                          key={cIdx}
                          className={
                            isEmpty
                              ? "text-xs text-muted-foreground/70 bg-muted/30"
                              : "text-xs whitespace-nowrap font-mono-code"
                          }
                        >
                          {isEmpty ? t.wizard.previewEmptyCell : text.slice(0, 60)}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
