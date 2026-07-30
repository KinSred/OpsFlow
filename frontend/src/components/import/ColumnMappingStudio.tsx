import type { ParseResult } from "../../domain/import/ImportEngine"
import type { SourceType } from "../../domain/import/columnInference"
import type { FieldMapping } from "../../store/importStore"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { getStandardFields } from "../../domain/import/columnInference"
import { MappingDropdown } from "./MappingDropdown"
import { Badge } from "../ui/badge"
import { AlertCircle, CheckCircle2 } from "lucide-react"

interface ColumnMappingStudioProps {
  sourceType: SourceType
  parseResult: ParseResult | null
  mappings: FieldMapping[]
  onUpdateMapping: (sourceColumn: string, targetField: string | null) => void
}

export function ColumnMappingStudio({ sourceType, parseResult, mappings, onUpdateMapping }: ColumnMappingStudioProps) {
  if (!parseResult) return null

  const { inferences } = parseResult.schema
  const standardFields = getStandardFields(sourceType)
  const usedFields = mappings.map(m => m.targetField).filter(Boolean) as string[]

  const requiredFields = standardFields.filter(f => f.required).map(f => f.id)
  const missingRequired = requiredFields.filter(rf => !usedFields.includes(rf))

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Ghép nối cột dữ liệu</h2>
          <p className="text-muted-foreground mt-1 text-sm max-w-2xl">
            Vui lòng kiểm tra và ghép nối các cột từ tệp của bạn với các trường chuẩn của hệ thống. 
            Các cột có biểu tượng cảnh báo cần được chú ý.
          </p>
        </div>
        
        {missingRequired.length > 0 ? (
          <div className="bg-destructive/10 text-destructive px-4 py-2 rounded-md flex items-center text-sm font-medium border border-destructive/20">
            <AlertCircle className="w-4 h-4 mr-2" />
            Thiếu {missingRequired.length} trường bắt buộc
          </div>
        ) : (
          <div className="bg-primary/10 text-primary px-4 py-2 rounded-md flex items-center text-sm font-medium border border-primary/20">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Đã đủ các trường bắt buộc
          </div>
        )}
      </div>

      <div className="border rounded-md shadow-sm bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-1/3">Cột nguồn (từ File)</TableHead>
              <TableHead className="w-[15%]">Giá trị mẫu</TableHead>
              <TableHead className="w-[10%] text-center">Độ tin cậy</TableHead>
              <TableHead className="w-[42%]">Trường chuẩn (OpsFlow)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inferences.map((inf, idx) => {
              const currentMapping = mappings.find(m => m.sourceColumn === inf.sourceColumn)?.targetField || null
              
              // Find duplicates
              const isDuplicate = currentMapping && mappings.filter(m => m.targetField === currentMapping).length > 1

              return (
                <TableRow key={idx}>
                  <TableCell>
                    <div className="font-semibold text-foreground">{inf.sourceColumn}</div>
                    <div className="text-xs text-muted-foreground mt-1 truncate" title={inf.reason}>
                      {inf.reason}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground space-y-1">
                      {inf.sampleValues.length > 0 ? (
                        inf.sampleValues.map((v, i) => (
                          <div key={i} className="truncate max-w-[150px] bg-muted/50 px-1 rounded" title={String(v)}>
                            {String(v)}
                          </div>
                        ))
                      ) : (
                        <span className="italic">Không có mẫu</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    {inf.confidence === "high" && <Badge variant="success">Cao</Badge>}
                    {inf.confidence === "medium" && <Badge variant="warning">TB</Badge>}
                    {inf.confidence === "low" && <Badge variant="secondary">Thấp</Badge>}
                    {inf.confidence === "none" && <span className="text-muted-foreground text-xs">—</span>}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-2">
                      <MappingDropdown 
                        value={currentMapping}
                        onChange={(val) => onUpdateMapping(inf.sourceColumn, val)}
                        suggestedField={inf.inferredField}
                        usedFields={usedFields}
                        sourceType={sourceType}
                      />
                      {isDuplicate && (
                        <div className="text-xs text-destructive flex items-center">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Trường này đang được ghép nối với nhiều cột
                        </div>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
