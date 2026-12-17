import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
  CheckCircle2,
  Clock3,
  Download,
  FileSpreadsheet,
  FileWarning,
  MessageSquareText,
  Search,
  Sparkles,
  X,
} from "lucide-react"
import { useImportStore } from "@/store/importStore"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { CarrierBadge } from "@/components/ui/CarrierBadge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { CarrierCode } from "@/domain/import/normalization"
import type {
  IssueCategory,
  IssueResolution,
  ReconciliationIssue,
  ReconRecord,
  ResolutionStatus,
} from "@/domain/reconciliation/engine"
import {
  exportExceptionsCsv,
  exportReconciliationXlsx,
  type ExportIssueRow,
} from "@/domain/export/reportExporter"
import {
  buildExportLocaleLabels,
  formatDateTime,
  formatTemplate,
  formatVnd,
  useI18n,
} from "@/i18n/useI18n"
import { cn } from "@/lib/utils"

type StatusTab = "all" | ResolutionStatus

const ISSUE_CATEGORIES: IssueCategory[] = [
  "cod",
  "fee",
  "missing_carrier",
  "missing_internal",
  "status",
  "weight",
  "duplicate",
]

function formatValueForField(
  fieldName: string,
  val: string | number | null,
  locale: "en" | "vi",
  statusMap: Record<string, string>
): string {
  if (val === null || val === undefined || val === "") return "—"
  if (fieldName === "status" && typeof val === "string") {
    return statusMap[val] ?? val
  }
  if (
    typeof val === "number" &&
    (fieldName === "cod_amount" ||
      fieldName === "shipping_fee" ||
      fieldName === "surcharge" ||
      fieldName === "cod_remittance")
  ) {
    return formatVnd(val, locale)
  }
  if (typeof val === "number" && fieldName === "weight") {
    return `${val.toLocaleString()} g`
  }
  return String(val)
}

export function Exceptions() {
  const { locale, t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()

  const runs = useImportStore((state) => state.runs)
  const activeRunId = useImportStore((state) => state.activeRunId)
  const reconResults = useImportStore((state) => state.reconResults)
  const resolutions = useImportStore((state) => state.resolutions)
  const updateIssueResolution = useImportStore((state) => state.updateIssueResolution)
  const bulkUpdateResolution = useImportStore((state) => state.bulkUpdateResolution)
  const loadDemoPreset = useImportStore((state) => state.loadDemoPreset)
  const addToast = useImportStore((state) => state.addToast)

  const initialCategoryParam = searchParams.get("category") as IssueCategory | null
  const initialQueryParam = searchParams.get("q") ?? ""

  const [activeTab, setActiveTab] = useState<StatusTab>("all")
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | "all">(
    initialCategoryParam && ISSUE_CATEGORIES.includes(initialCategoryParam) ? initialCategoryParam : "all"
  )
  const [carrierFilter, setCarrierFilter] = useState<CarrierCode | "all">("all")
  const [searchQuery, setSearchQuery] = useState(initialQueryParam)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isExportingXlsx, setIsExportingXlsx] = useState(false)

  // Modal state for note + status edit
  const [editingItem, setEditingItem] = useState<ExportIssueRow | null>(null)
  const [draftStatus, setDraftStatus] = useState<ResolutionStatus>("open")
  const [draftNote, setDraftNote] = useState("")

  useEffect(() => {
    const cat = searchParams.get("category") as IssueCategory | null
    if (cat && ISSUE_CATEGORIES.includes(cat)) {
      setCategoryFilter(cat)
    }
    const q = searchParams.get("q")
    if (q !== null) {
      setSearchQuery(q)
    }
  }, [searchParams])

  const activeRun = runs.find((r) => r.id === activeRunId) ?? null

  const allItems: ExportIssueRow[] = useMemo(() => {
    return reconResults.flatMap((record: ReconRecord) =>
      record.issues.map((issue: ReconciliationIssue) => {
        const res: IssueResolution = resolutions[issue.id] ?? {
          status: "open",
          note: "",
          updatedAt: "",
        }
        return { record, issue, resolution: res }
      })
    )
  }, [reconResults, resolutions])

  const availableCarriers = useMemo(() => {
    const set = new Set<CarrierCode>()
    for (const item of allItems) set.add(item.record.carrier)
    return Array.from(set)
  }, [allItems])

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allItems.filter(({ record, issue, resolution }) => {
      if (activeTab !== "all" && resolution.status !== activeTab) return false
      if (categoryFilter !== "all" && issue.category !== categoryFilter) return false
      if (carrierFilter !== "all" && record.carrier !== carrierFilter) return false
      if (q) {
        const issueLabel = t.issueTypes[issue.issueType].label
        const hay = `${record.trackingCode ?? ""} ${record.orderCode ?? ""} ${record.recipientName ?? ""} ${record.carrier} ${issueLabel} ${resolution.note}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [allItems, activeTab, categoryFilter, carrierFilter, searchQuery, t.issueTypes])

  const tabCounts = useMemo(() => {
    const counts: Record<StatusTab, number> = {
      all: allItems.length,
      open: 0,
      investigating: 0,
      resolved: 0,
    }
    for (const item of allItems) {
      counts[item.resolution.status]++
    }
    return counts
  }, [allItems])

  const visibleSelectedIds = useMemo(() => {
    const visibleSet = new Set(filteredItems.map((i) => i.issue.id))
    return Array.from(selectedIds).filter((id) => visibleSet.has(id))
  }, [filteredItems, selectedIds])

  const allVisibleSelected =
    filteredItems.length > 0 && visibleSelectedIds.length === filteredItems.length

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredItems.map((i) => i.issue.id)))
    }
  }

  const toggleSelectRow = (issueId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(issueId)) next.delete(issueId)
      else next.add(issueId)
      return next
    })
  }

  const handleBulkStatus = (status: ResolutionStatus) => {
    if (visibleSelectedIds.length === 0) return
    bulkUpdateResolution(visibleSelectedIds, status)
    addToast(
      formatTemplate(t.toasts.bulkUpdated, {
        count: visibleSelectedIds.length,
        status: t.resolutionStatus[status],
      }),
      "success"
    )
    setSelectedIds(new Set())
  }

  const openNoteModal = (item: ExportIssueRow) => {
    setEditingItem(item)
    setDraftStatus(item.resolution.status)
    setDraftNote(item.resolution.note)
  }

  const saveNoteModal = () => {
    if (!editingItem) return
    updateIssueResolution(editingItem.issue.id, draftStatus, draftNote.trim())
    addToast(t.toasts.noteSaved, "success")
    setEditingItem(null)
  }

  const handleExportCsv = () => {
    const targetItems =
      visibleSelectedIds.length > 0
        ? filteredItems.filter((item) => visibleSelectedIds.includes(item.issue.id))
        : filteredItems
    exportExceptionsCsv(targetItems, buildExportLocaleLabels(t), locale)
    addToast(formatTemplate(t.toasts.exportCsvDone, { count: targetItems.length }), "success")
  }

  const handleExportXlsx = async () => {
    if (isExportingXlsx) return
    setIsExportingXlsx(true)
    try {
      const targetItems =
        visibleSelectedIds.length > 0
          ? filteredItems.filter((item) => visibleSelectedIds.includes(item.issue.id))
          : filteredItems
      await exportReconciliationXlsx({
        runName: activeRun?.name ?? t.wizard.defaultRunName,
        records: reconResults,
        issueItems: targetItems,
        resolutions,
        labels: buildExportLocaleLabels(t),
        locale,
      })
      addToast(t.toasts.exportXlsxDone, "success")
    } finally {
      setIsExportingXlsx(false)
    }
  }

  const handleResetFilters = () => {
    setActiveTab("all")
    setCategoryFilter("all")
    setCarrierFilter("all")
    setSearchQuery("")
    setSearchParams({})
  }

  if (reconResults.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.exceptions.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.exceptions.subtitle}</p>
        </div>

        <Card>
          <CardContent className="p-8 text-center max-w-lg mx-auto space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-muted text-muted-foreground flex items-center justify-center">
              <FileWarning className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">{t.exceptions.emptyTitle}</h2>
            <p className="text-sm text-muted-foreground">{t.exceptions.emptyDesc}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                onClick={() => {
                  const run = loadDemoPreset("multi")
                  addToast(formatTemplate(t.toasts.demoLoaded, { name: run.name }), "success")
                }}
              >
                <Sparkles className="h-4 w-4" />
                {t.exceptions.loadDemoCta}
              </Button>
              <Button variant="outline" asChild>
                <Link to="/wizard">
                  <FileSpreadsheet className="h-4 w-4" />
                  {t.exceptions.startWizardCta}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header & Exports */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.exceptions.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.exceptions.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            data-testid="export-csv-btn"
            onClick={handleExportCsv}
            disabled={filteredItems.length === 0}
          >
            <Download className="h-4 w-4" />
            {t.exceptions.exportFilteredCsv}
          </Button>
          <Button
            variant="default"
            size="sm"
            data-testid="export-xlsx-btn"
            onClick={handleExportXlsx}
            disabled={isExportingXlsx}
          >
            <FileSpreadsheet className="h-4 w-4" />
            {t.exceptions.exportFullXlsx}
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {(["all", "open", "investigating", "resolved"] as StatusTab[]).map((tab) => {
          const label = tab === "all" ? t.exceptions.allTab : t.resolutionStatus[tab]
          const isActive = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              data-testid={`status-tab-${tab}`}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <span>{label}</span>
              <span
                className={cn(
                  "font-mono-code text-[11px] px-1.5 py-0.5 rounded",
                  isActive ? "bg-white/20 text-white" : "bg-secondary text-foreground"
                )}
              >
                {tabCounts[tab]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            data-testid="exceptions-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.exceptions.searchPlaceholder}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t.exceptions.categoryFilterLabel}
            data-testid="exceptions-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | "all")}
            className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">{t.exceptions.allCategories}</option>
            {ISSUE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t.issueCategories[cat]}
              </option>
            ))}
          </select>

          <select
            aria-label={t.exceptions.carrierFilterLabel}
            data-testid="exceptions-carrier-filter"
            value={carrierFilter}
            onChange={(e) => setCarrierFilter(e.target.value as CarrierCode | "all")}
            className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">{t.exceptions.allCarriers}</option>
            {availableCarriers.map((c) => (
              <option key={c} value={c}>
                {t.carriers[c]}
              </option>
            ))}
          </select>

          {(activeTab !== "all" || categoryFilter !== "all" || carrierFilter !== "all" || searchQuery) && (
            <Button variant="ghost" size="sm" onClick={handleResetFilters}>
              {t.exceptions.resetFilters}
            </Button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {visibleSelectedIds.length > 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/8 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-primary">
            {formatTemplate(t.exceptions.selectedCount, { count: visibleSelectedIds.length })}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => handleBulkStatus("open")}>
              {t.exceptions.markOpen}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleBulkStatus("investigating")}>
              <Clock3 className="h-3.5 w-3.5" />
              {t.exceptions.markInvestigating}
            </Button>
            <Button size="sm" variant="default" onClick={() => handleBulkStatus("resolved")}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.exceptions.markResolved}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
              {t.exceptions.clearSelection}
            </Button>
          </div>
        </div>
      )}

      {/* Exceptions Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <input
                    type="checkbox"
                    aria-label={t.exceptions.selectAllAria}
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                  />
                </TableHead>
                <TableHead className="min-w-[140px]">{t.exceptions.colReference}</TableHead>
                <TableHead className="min-w-[210px]">{t.exceptions.colIssue}</TableHead>
                <TableHead className="min-w-[210px]">{t.exceptions.colComparison}</TableHead>
                <TableHead className="min-w-[190px]">{t.exceptions.colAction}</TableHead>
                <TableHead className="min-w-[195px]">{t.exceptions.colResolution}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-28 text-center text-sm text-muted-foreground">
                    {t.exceptions.noMatchingExceptions}
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => {
                  const { record, issue, resolution } = item
                  const issueInfo = t.issueTypes[issue.issueType]
                  const isChecked = selectedIds.has(issue.id)

                  const formattedInternal = formatValueForField(
                    issue.fieldName,
                    issue.internalValue,
                    locale,
                    t.canonicalStatus
                  )
                  const formattedCarrier = formatValueForField(
                    issue.fieldName,
                    issue.carrierValue,
                    locale,
                    t.canonicalStatus
                  )
                  const formattedDiff =
                    typeof issue.difference === "number"
                      ? issue.fieldName === "weight"
                        ? `${issue.difference.toLocaleString()} g`
                        : formatVnd(issue.difference, locale)
                      : issue.difference

                  return (
                    <TableRow key={issue.id} data-state={isChecked ? "selected" : undefined}>
                      <TableCell className="align-top pt-3.5">
                        <input
                          type="checkbox"
                          aria-label={`${t.exceptions.selectRowAria} ${record.trackingCode || record.orderCode || issue.id}`}
                          checked={isChecked}
                          onChange={() => toggleSelectRow(issue.id)}
                          className="h-4 w-4 rounded border-input accent-primary cursor-pointer"
                        />
                      </TableCell>

                      <TableCell className="align-top">
                        <div className="space-y-1">
                          <div className="font-mono-code text-xs font-medium text-foreground">
                            {record.trackingCode || "—"}
                          </div>
                          <div className="font-mono-code text-[11px] text-muted-foreground">
                            {record.orderCode || "—"}
                          </div>
                          <div className="pt-0.5">
                            <CarrierBadge carrier={record.carrier} />
                          </div>
                          {record.recipientName && (
                            <div className="text-xs text-muted-foreground truncate max-w-[150px]">
                              {record.recipientName}
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="align-top">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                issue.severity === "high"
                                  ? "destructive"
                                  : issue.severity === "medium"
                                    ? "warning"
                                    : "secondary"
                              }
                            >
                              {issueInfo.label}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {issueInfo.explanation}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell className="align-top">
                        <div className="text-xs space-y-1 font-mono-code">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-sans text-muted-foreground">{t.exceptions.internalLabel}:</span>
                            <span className="text-foreground font-medium">{formattedInternal}</span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-sans text-muted-foreground">{t.exceptions.carrierLabel}:</span>
                            <span className="text-foreground font-medium">{formattedCarrier}</span>
                          </div>
                          {formattedDiff !== null && formattedDiff !== "" && (
                            <div className="flex items-center justify-between gap-3 pt-1 border-t border-border/60">
                              <span className="font-sans text-muted-foreground">{t.exceptions.varianceLabel}:</span>
                              <span
                                className={cn(
                                  "font-semibold",
                                  issue.severity === "low" ? "text-warning" : "text-destructive"
                                )}
                              >
                                {formattedDiff}
                              </span>
                            </div>
                          )}
                          {issue.tolerance !== "N/A" && (
                            <div className="text-[11px] font-sans text-muted-foreground">
                              {t.exceptions.toleranceLabel}: <span className="font-mono-code">{issue.tolerance}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="align-top">
                        <p className="text-xs text-foreground leading-relaxed">{issueInfo.action}</p>
                      </TableCell>

                      <TableCell className="align-top">
                        <div className="space-y-2">
                          <select
                            aria-label={`${t.exceptions.statusLabel} ${record.trackingCode || record.orderCode}`}
                            data-testid={`status-select-${issue.id}`}
                            value={resolution.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as ResolutionStatus
                              updateIssueResolution(issue.id, nextStatus)
                            }}
                            className={cn(
                              "h-8 w-full rounded-lg border px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              resolution.status === "resolved" &&
                                "border-emerald-200 bg-emerald-50 text-emerald-900",
                              resolution.status === "investigating" &&
                                "border-amber-200 bg-amber-50 text-amber-900",
                              resolution.status === "open" &&
                                "border-red-200 bg-red-50 text-red-900"
                            )}
                          >
                            <option value="open">{t.resolutionStatus.open}</option>
                            <option value="investigating">{t.resolutionStatus.investigating}</option>
                            <option value="resolved">{t.resolutionStatus.resolved}</option>
                          </select>

                          {resolution.note && (
                            <div className="rounded-md border border-border bg-muted/40 p-2 text-xs text-foreground leading-snug">
                              {resolution.note}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              data-testid={`note-btn-${issue.id}`}
                              onClick={() => openNoteModal(item)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                            >
                              <MessageSquareText className="h-3.5 w-3.5" />
                              {resolution.note ? t.exceptions.editNote : t.exceptions.addNote}
                            </button>
                            {resolution.updatedAt && (
                              <span className="text-[10px] font-mono-code text-muted-foreground">
                                {formatDateTime(resolution.updatedAt, locale)}
                              </span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>

          <div className="px-4 py-2.5 border-t border-border bg-muted/30 text-xs text-muted-foreground">
            {formatTemplate(t.exceptions.showingCount, {
              shown: filteredItems.length,
              total: allItems.length,
            })}
          </div>
        </CardContent>
      </Card>

      {/* Persisted Audit Note & Status Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-label={t.exceptions.noteModalTitle}
          onClick={() => setEditingItem(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-card shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div>
                <h2 className="text-sm font-semibold text-foreground">{t.exceptions.noteModalTitle}</h2>
                <div className="text-xs font-mono-code text-muted-foreground mt-0.5">
                  {editingItem.record.trackingCode || editingItem.record.orderCode} ·{" "}
                  {t.issueTypes[editingItem.issue.issueType].label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label={t.exceptions.cancel}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="modal-resolution-status" className="text-xs font-medium text-foreground block">
                  {t.exceptions.statusLabel}
                </label>
                <select
                  id="modal-resolution-status"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as ResolutionStatus)}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="open">{t.resolutionStatus.open}</option>
                  <option value="investigating">{t.resolutionStatus.investigating}</option>
                  <option value="resolved">{t.resolutionStatus.resolved}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-audit-note" className="text-xs font-medium text-foreground block">
                  {t.exceptions.noteLabel}
                </label>
                <textarea
                  id="modal-audit-note"
                  data-testid="audit-note-textarea"
                  rows={4}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder={t.exceptions.notePlaceholder}
                  className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-border bg-muted/30 flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditingItem(null)}>
                {t.exceptions.cancel}
              </Button>
              <Button size="sm" data-testid="save-note-btn" onClick={saveNoteModal}>
                {t.exceptions.saveChanges}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
