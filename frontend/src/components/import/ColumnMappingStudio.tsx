import type { ParseResult } from "../../domain/import/ImportEngine"
import { getStandardFields, type SourceType } from "../../domain/import/columnInference"
import type { FieldMapping } from "../../store/importStore"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { MappingDropdown } from "./MappingDropdown"
import { Badge } from "../ui/badge"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { formatTemplate, useI18n } from "@/i18n/useI18n"

interface ColumnMappingStudioProps {
  sourceType: SourceType
  parseResult: ParseResult | null
  mappings: FieldMapping[]
  onUpdateMapping: (sourceColumn: string, targetField: string | null) => void
}

export function ColumnMappingStudio({
  sourceType,
  parseResult,
  mappings,
  onUpdateMapping,
}: ColumnMappingStudioProps) {
  const { t } = useI18n()

  if (!parseResult) return null

  const { inferences } = parseResult.schema
  const standardFields = getStandardFields(sourceType)
  const usedFields = mappings.map((m) => m.targetField).filter(Boolean) as string[]

  const requiredFields = standardFields.filter((f) => f.required).map((f) => f.id)
  const missingRequired = requiredFields.filter((rf) => !usedFields.includes(rf))

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {sourceType === "internal" ? t.wizard.mappingTitleInternal : t.wizard.mappingTitleCarrier}
          </h2>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm max-w-2xl">
            {t.wizard.mappingSubtitle}
          </p>
        </div>

        {missingRequired.length > 0 ? (
          <div className="bg-red-50 text-red-800 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-medium border border-red-200 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formatTemplate(t.wizard.missingRequired, { count: missingRequired.length })}</span>
          </div>
        ) : (
          <div className="bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-medium border border-emerald-200 shrink-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.wizard.requiredReady}</span>
          </div>
        )}
      </div>

      <div className="border border-border rounded-xl bg-card overflow-visible">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[30%]">{t.wizard.colSourceColumn}</TableHead>
              <TableHead className="w-[24%]">{t.wizard.colSampleValues}</TableHead>
              <TableHead className="w-[12%] text-center">{t.wizard.colConfidence}</TableHead>
              <TableHead className="w-[34%]">{t.wizard.colTargetField}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inferences.map((inf) => {
              const currentMapping =
                mappings.find((m) => m.sourceColumn === inf.sourceColumn)?.targetField || null
              const isDuplicate =
                Boolean(currentMapping) &&
                mappings.filter((m) => m.targetField === currentMapping).length > 1

              return (
                <TableRow key={inf.sourceColumn}>
                  <TableCell>
                    <div className="font-medium text-foreground text-sm">{inf.sourceColumn}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t.inferenceReasons[inf.reasonCode]}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-muted-foreground space-y-1 font-mono-code">
                      {inf.sampleValues.length > 0 ? (
                        inf.sampleValues.map((v, i) => (
                          <div
                            key={i}
                            className="truncate max-w-[180px] bg-muted/60 px-1.5 py-0.5 rounded"
                            title={String(v)}
                          >
                            {String(v)}
                          </div>
                        ))
                      ) : (
                        <span className="text-muted-foreground/70">{t.wizard.noSamples}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    {inf.confidence === "high" && (
                      <Badge variant="success">{t.wizard.confidenceHigh}</Badge>
                    )}
                    {inf.confidence === "medium" && (
                      <Badge variant="warning">{t.wizard.confidenceMedium}</Badge>
                    )}
                    {inf.confidence === "low" && (
                      <Badge variant="secondary">{t.wizard.confidenceLow}</Badge>
                    )}
                    {inf.confidence === "none" && (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1.5">
                      <MappingDropdown
                        value={currentMapping}
                        onChange={(val) => onUpdateMapping(inf.sourceColumn, val)}
                        suggestedField={inf.inferredField}
                        usedFields={usedFields}
                        sourceType={sourceType}
                      />
                      {isDuplicate && (
                        <div className="text-xs text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.wizard.duplicateFieldWarning}</span>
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
