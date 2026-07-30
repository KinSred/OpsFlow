import type { ParseResult } from "../../domain/import/ImportEngine"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { FileSpreadsheet, Layers } from "lucide-react"

interface DataPreviewProps {
  parseResult: ParseResult | null
}

export function DataPreview({ parseResult }: DataPreviewProps) {
  if (!parseResult) return null

  const { metadata, preview, totalRows } = parseResult

  return (
    <div className="space-y-6">
      <div className="flex gap-4 p-4 border rounded-lg bg-muted/20">
        <div className="flex items-center gap-3 w-1/3">
          <div className="p-2 bg-primary/10 rounded text-primary">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Tệp tin</div>
            <div className="font-medium truncate" title={metadata.filename}>{metadata.filename}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 w-1/3 border-l pl-4">
          <div className="p-2 bg-primary/10 rounded text-primary">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Kích thước</div>
            <div className="font-medium">{(metadata.size / 1024).toFixed(1)} KB</div>
          </div>
        </div>
        <div className="flex items-center gap-3 w-1/3 border-l pl-4">
          <div className="p-2 bg-primary/10 rounded text-primary">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Tổng dòng (ước tính)</div>
            <div className="font-medium">{totalRows.toLocaleString()} dòng</div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold mb-3">Dữ liệu mẫu (50 dòng đầu)</h3>
        <div className="border rounded-md max-h-[400px] overflow-auto relative">
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0 z-10 shadow-sm">
              <TableRow>
                {preview.columns.map((col, i) => (
                  <TableHead key={i} className="whitespace-nowrap font-semibold">
                    {col || `Cột ${i+1}`}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={preview.columns.length} className="text-center h-24 text-muted-foreground">
                    Không có dữ liệu
                  </TableCell>
                </TableRow>
              ) : (
                preview.rows.map((row, rIdx) => (
                  <TableRow key={rIdx}>
                    {preview.columns.map((col, cIdx) => {
                      const val = row[col]
                      const isEmpty = val === null || val === undefined || val === ""
                      return (
                        <TableCell key={cIdx} className={isEmpty ? "bg-warning/10 text-muted-foreground italic" : "whitespace-nowrap"}>
                          {isEmpty ? "Trống" : String(val).substring(0, 50)}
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
