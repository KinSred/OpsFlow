import { useState } from "react"
import type { ParseResult } from "../../domain/import/ImportEngine"
import { getStandardFields, type SourceType } from "../../domain/import/columnInference"
import type { FieldMapping, MappingProfile } from "../../store/importStore"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table"
import { MappingDropdown } from "./MappingDropdown"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  FileSpreadsheet,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react"
import { formatTemplate, useI18n } from "@/i18n/useI18n"

interface ColumnMappingStudioProps {
  sourceType: SourceType
  parseResult: ParseResult | null
  mappings: FieldMapping[]
  onUpdateMapping: (sourceColumn: string, targetField: string | null) => void
  onChangeSheet?: (sheetName: string) => void
  onChangeHeaderRow?: (headerRowIndex: number) => void
  isReparsing?: boolean
  profiles?: MappingProfile[]
  onSaveProfile?: (name: string) => void
  onApplyProfile?: (profileId: string) => void
  onDeleteProfile?: (profileId: string) => void
}

export function ColumnMappingStudio({
  sourceType,
  parseResult,
  mappings,
  onUpdateMapping,
  onChangeSheet,
  onChangeHeaderRow,
  isReparsing = false,
  profiles = [],
  onSaveProfile,
  onApplyProfile,
  onDeleteProfile,
}: ColumnMappingStudioProps) {
  const { t } = useI18n()
  const [selectedProfileId, setSelectedProfileId] = useState("")
  const [newProfileName, setNewProfileName] = useState("")

  if (!parseResult) return null

  const { inferences } = parseResult.schema
  const { sheetNames, selectedSheet, detectedHeaderRowIndex, headerRowIndex } = parseResult.metadata
  const rawTopRows = parseResult.preview.rawTopRows ?? []

  const standardFields = getStandardFields(sourceType)
  const usedFields = mappings.map((m) => m.targetField).filter(Boolean) as string[]
  const requiredFields = standardFields.filter((f) => f.required).map((f) => f.id)
  const missingRequired = requiredFields.filter((rf) => !usedFields.includes(rf))

  const matchingProfiles = profiles.filter((p) => p.sourceType === sourceType)

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newProfileName.trim()
    if (!trimmed || !onSaveProfile) return
    onSaveProfile(trimmed)
    setNewProfileName("")
  }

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

      {/* Sheet, Header Row Detection & Saved Mapping Profiles Toolbar */}
      <div className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          {sheetNames && sheetNames.length > 1 && onChangeSheet && (
            <div className="space-y-1 min-w-[180px]">
              <label
                htmlFor={`sheet-select-${sourceType}`}
                className="text-[11px] font-medium text-muted-foreground flex items-center gap-1"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-primary" />
                {t.wizard.sheetSelectLabel}
              </label>
              <select
                id={`sheet-select-${sourceType}`}
                data-testid={`sheet-select-${sourceType}`}
                disabled={isReparsing}
                value={selectedSheet ?? sheetNames[0]}
                onChange={(e) => onChangeSheet(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {rawTopRows.length > 0 && onChangeHeaderRow && (
            <div className="space-y-1 min-w-[220px] flex-1 max-w-md">
              <label
                htmlFor={`header-row-select-${sourceType}`}
                className="text-[11px] font-medium text-muted-foreground flex items-center gap-1"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                {t.wizard.headerRowSelectLabel}
              </label>
              <select
                id={`header-row-select-${sourceType}`}
                data-testid={`header-row-select-${sourceType}`}
                disabled={isReparsing}
                value={headerRowIndex}
                onChange={(e) => onChangeHeaderRow(Number(e.target.value))}
                className="h-8 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {rawTopRows.map((cells, idx) => {
                  const preview = cells.filter(Boolean).slice(0, 3).join(", ")
                  const isAuto = idx === detectedHeaderRowIndex
                  const rowLabel = formatTemplate(t.wizard.headerRowOption, { row: idx + 1 })
                  return (
                    <option key={idx} value={idx}>
                      {rowLabel}
                      {isAuto ? ` (${t.wizard.headerAutoDetectedTag})` : ""}
                      {preview ? ` — ${preview.slice(0, 48)}` : ""}
                    </option>
                  )
                })}
              </select>
            </div>
          )}

          {headerRowIndex > 0 && headerRowIndex === detectedHeaderRowIndex && (
            <div
              data-testid={`auto-header-notice-${sourceType}`}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-900 flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              <span>
                {formatTemplate(t.wizard.headerAutoSkippedNotice, {
                  row: headerRowIndex + 1,
                  skipped: headerRowIndex,
                })}
              </span>
            </div>
          )}
        </div>

        {/* Saved Mapping Profiles */}
        {(onSaveProfile || onApplyProfile) && (
          <div className="pt-2.5 border-t border-border/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-foreground inline-flex items-center gap-1.5">
                <Bookmark className="h-3.5 w-3.5 text-primary" />
                {t.wizard.profilesTitle}:
              </span>
              {matchingProfiles.length > 0 ? (
                <>
                  <select
                    aria-label={t.wizard.profilesTitle}
                    data-testid={`profile-select-${sourceType}`}
                    value={selectedProfileId}
                    onChange={(e) => setSelectedProfileId(e.target.value)}
                    className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">{t.wizard.profileSelectPlaceholder}</option>
                    {matchingProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-testid={`apply-profile-btn-${sourceType}`}
                    disabled={!selectedProfileId}
                    onClick={() => {
                      if (selectedProfileId && onApplyProfile) {
                        onApplyProfile(selectedProfileId)
                      }
                    }}
                    className="h-8"
                  >
                    {t.wizard.applyProfileBtn}
                  </Button>
                  {selectedProfileId && onDeleteProfile && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label={t.wizard.deleteProfileAria}
                      className="h-8 px-2 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        onDeleteProfile(selectedProfileId)
                        setSelectedProfileId("")
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </>
              ) : (
                <span className="text-xs text-muted-foreground">{t.wizard.noSavedProfiles}</span>
              )}
            </div>

            {onSaveProfile && (
              <form onSubmit={handleSaveProfile} className="flex items-center gap-2">
                <Input
                  data-testid={`profile-name-input-${sourceType}`}
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder={t.wizard.profileNamePlaceholder}
                  className="h-8 w-48 sm:w-56 text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  data-testid={`save-profile-btn-${sourceType}`}
                  disabled={!newProfileName.trim()}
                  className="h-8 shrink-0"
                >
                  <Save className="h-3.5 w-3.5" />
                  {t.wizard.saveProfileBtn}
                </Button>
              </form>
            )}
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
                            {v instanceof Date ? v.toISOString().slice(0, 10) : String(v)}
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
