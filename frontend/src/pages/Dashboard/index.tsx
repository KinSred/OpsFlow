import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  Search,
  Sparkles,
  Upload,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { CarrierBadge } from "@/components/ui/CarrierBadge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TablePagination } from "@/components/ui/TablePagination"
import { ReconciliationBreakdown } from "@/components/dashboard/ReconciliationBreakdown"
import { useImportStore } from "@/store/importStore"
import {
  isToleranceIssue,
  summarizeReconciliation,
  type IssueCategory,
  type ReconRecordStatus,
} from "@/domain/reconciliation/engine"
import type { CarrierCode } from "@/domain/import/normalization"
import type { DemoPresetId } from "@/domain/demo/demoDatasets"
import { exportReconciliationXlsx } from "@/domain/export/reportExporter"
import {
  buildExportLocaleLabels,
  formatDateTime,
  formatSignedVnd,
  formatTemplate,
  formatVnd,
  useI18n,
} from "@/i18n/useI18n"

export function Dashboard() {
  const { locale, t } = useI18n()
  const navigate = useNavigate()

  const runs = useImportStore((state) => state.runs)
  const activeRunId = useImportStore((state) => state.activeRunId)
  const reconResults = useImportStore((state) => state.reconResults)
  const resolutions = useImportStore((state) => state.resolutions)
  const loadDemoPreset = useImportStore((state) => state.loadDemoPreset)
  const addToast = useImportStore((state) => state.addToast)

  const [carrierFilter, setCarrierFilter] = useState<CarrierCode | "all">("all")
  const [statusFilter, setStatusFilter] = useState<ReconRecordStatus | "all">("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [isExporting, setIsExporting] = useState(false)

  const activeRun = runs.find((r) => r.id === activeRunId) ?? null
  const hasData = reconResults.length > 0

  useEffect(() => {
    setCurrentPage(1)
  }, [activeRunId, carrierFilter, statusFilter, searchQuery, pageSize])

  const summary = useMemo(
    () => summarizeReconciliation(reconResults, resolutions),
    [reconResults, resolutions]
  )

  const availableCarriers = useMemo(() => {
    const set = new Set<CarrierCode>()
    for (const r of reconResults) set.add(r.carrier)
    return Array.from(set)
  }, [reconResults])

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return reconResults.filter((rec) => {
      if (carrierFilter !== "all" && rec.carrier !== carrierFilter) return false
      if (statusFilter !== "all" && rec.status !== statusFilter) return false
      if (q) {
        const hay = `${rec.trackingCode ?? ""} ${rec.orderCode ?? ""} ${rec.recipientName ?? ""} ${rec.carrier}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [reconResults, carrierFilter, statusFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredRecords.slice(start, start + pageSize)
  }, [filteredRecords, safePage, pageSize])

  const handleLoadDemo = (preset: DemoPresetId) => {
    const run = loadDemoPreset(preset)
    setCarrierFilter("all")
    setStatusFilter("all")
    setSearchQuery("")
    setCurrentPage(1)
    addToast(formatTemplate(t.toasts.demoLoaded, { name: run.name }), "success")
  }

  const handleExportXlsx = async () => {
    if (!hasData || isExporting) return
    setIsExporting(true)
    try {
      const issueItems = reconResults.flatMap((record) =>
        record.issues
          .filter((issue) => !isToleranceIssue(issue))
          .map((issue) => ({
            record,
            issue,
            resolution: resolutions[issue.id] ?? { status: "open" as const, note: "", updatedAt: "" },
          }))
      )
      await exportReconciliationXlsx({
        runName: activeRun?.name ?? t.wizard.defaultRunName,
        records: reconResults,
        issueItems,
        resolutions,
        labels: buildExportLocaleLabels(t, locale),
        locale,
      })
      addToast(t.toasts.exportXlsxDone, "success")
    } finally {
      setIsExporting(false)
    }
  }

  const handleSelectCategory = (category: IssueCategory) => {
    navigate(`/exceptions?category=${encodeURIComponent(category)}`)
  }

  const demoPresetButtons: { id: DemoPresetId; label: string }[] = [
    { id: "multi", label: t.dashboard.presetMulti },
    { id: "ghn", label: t.dashboard.presetGhn },
    { id: "ghtk", label: t.dashboard.presetGhtk },
    { id: "viettelpost", label: t.dashboard.presetVtp },
    { id: "jt", label: t.dashboard.presetJt },
    { id: "spx", label: t.dashboard.presetSpx },
  ]

  if (!hasData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.dashboard.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.dashboard.subtitleEmpty}</p>
        </div>

        <Card className="border-border">
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {t.dashboard.emptyTitle}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t.dashboard.emptyDescription}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                data-testid="load-demo-multi"
                onClick={() => handleLoadDemo("multi")}
              >
                <Sparkles className="h-4 w-4" />
                {t.dashboard.loadDemoPrimary}
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/wizard">
                  <Upload className="h-4 w-4" />
                  {t.dashboard.uploadOwnFiles}
                </Link>
              </Button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground mr-1">{t.dashboard.demoPresetsLabel}:</span>
              {demoPresetButtons.slice(1).map((preset) => (
                <Button
                  key={preset.id}
                  variant="secondary"
                  size="sm"
                  onClick={() => handleLoadDemo(preset.id)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-border">
              <div className="rounded-lg border border-border/80 bg-muted/30 p-4 space-y-1.5">
                <div className="text-sm font-semibold text-foreground">{t.dashboard.emptyStep1Title}</div>
                <p className="text-xs text-muted-foreground leading-relaxed">{t.dashboard.emptyStep1Desc}</p>
              </div>
              <div className="rounded-lg border border-border/80 bg-muted/30 p-4 space-y-1.5">
                <div className="text-sm font-semibold text-foreground">{t.dashboard.emptyStep2Title}</div>
                <p className="text-xs text-muted-foreground leading-relaxed">{t.dashboard.emptyStep2Desc}</p>
              </div>
              <div className="rounded-lg border border-border/80 bg-muted/30 p-4 space-y-1.5">
                <div className="text-sm font-semibold text-foreground">{t.dashboard.emptyStep3Title}</div>
                <p className="text-xs text-muted-foreground leading-relaxed">{t.dashboard.emptyStep3Desc}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.dashboard.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeRun
              ? `${activeRun.name} · ${formatDateTime(activeRun.createdAt, locale)}`
              : t.dashboard.subtitleActive}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportXlsx} disabled={isExporting}>
            <Download className="h-4 w-4" />
            {t.dashboard.exportXlsx}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/wizard">
              <FileSpreadsheet className="h-4 w-4" />
              {t.dashboard.uploadOwnFiles}
            </Link>
          </Button>
          <Button variant="default" size="sm" asChild>
            <Link to="/exceptions">
              {t.dashboard.viewExceptions}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Quick Demo Preset Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
        <span className="font-medium text-muted-foreground mr-1">{t.dashboard.demoPresetsLabel}:</span>
        {demoPresetButtons.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleLoadDemo(preset.id)}
            className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeRun?.presetId === preset.id
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-background text-foreground hover:bg-accent"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="font-medium">{t.dashboard.kpiTotalOrders}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-foreground">
              {summary.totalOrders.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{t.dashboard.kpiTotalOrdersHint}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="font-medium">{t.dashboard.kpiMatchRate}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-primary">
              {summary.matchRate}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.matchedOrders + summary.matchedWithToleranceOrders} / {summary.totalOrders}{" "}
              · {t.dashboard.kpiMatchRateHint}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="font-medium">{t.dashboard.kpiTotalVariance}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-destructive">
              {formatVnd(summary.totalFinancialVariance, locale)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatTemplate(t.dashboard.kpiVarianceExceptionsCount, { count: summary.exceptionOrders })}
              {summary.toleranceIssueCount > 0 && (
                <>
                  {" · "}
                  {formatTemplate(t.dashboard.kpiToleranceNotesHint, {
                    count: summary.toleranceIssueCount,
                  })}
                </>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="font-medium">{t.dashboard.kpiResolutionProgress}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums text-success">
              {summary.resolutionCounts.resolvedRate}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.resolutionCounts.resolved}/{summary.resolutionCounts.total}{" "}
              {t.dashboard.kpiResolutionProgressHint}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Visual Breakdown & Carrier Comparison */}
      <ReconciliationBreakdown
        summary={summary}
        selectedCarrier={carrierFilter}
        onSelectCarrier={setCarrierFilter}
        onSelectCategory={handleSelectCategory}
      />

      {/* Reconciled Orders Ledger */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <CardTitle>{t.dashboard.ordersTableTitle}</CardTitle>
              <CardDescription>{t.dashboard.ordersTableSubtitle}</CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.dashboard.searchOrdersPlaceholder}
                  className="pl-8 h-8 text-xs"
                />
              </div>

              <select
                aria-label={t.dashboard.colCarrier}
                value={carrierFilter}
                onChange={(e) => setCarrierFilter(e.target.value as CarrierCode | "all")}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">{t.dashboard.filterAllCarriers}</option>
                {availableCarriers.map((c) => (
                  <option key={c} value={c}>
                    {t.carriers[c]}
                  </option>
                ))}
              </select>

              <select
                aria-label={t.dashboard.colStatus}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ReconRecordStatus | "all")}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">{t.dashboard.filterAllStatuses}</option>
                <option value="matched">{t.recordStatus.matched}</option>
                <option value="matched_with_tolerance">{t.recordStatus.matched_with_tolerance}</option>
                <option value="exception">{t.recordStatus.exception}</option>
              </select>

              {(carrierFilter !== "all" || statusFilter !== "all" || searchQuery) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCarrierFilter("all")
                    setStatusFilter("all")
                    setSearchQuery("")
                  }}
                >
                  {t.dashboard.clearFilters}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="border-t border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.dashboard.colOrderRef}</TableHead>
                  <TableHead>{t.dashboard.colCarrier}</TableHead>
                  <TableHead>{t.dashboard.colRecipient}</TableHead>
                  <TableHead className="text-right">{t.dashboard.colCodCompare}</TableHead>
                  <TableHead className="text-right">{t.dashboard.colFeeCompare}</TableHead>
                  <TableHead>{t.dashboard.colStatus}</TableHead>
                  <TableHead>{t.dashboard.colIssues}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                      {t.dashboard.noMatchingOrders}
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedRecords.map((rec) => {
                    const intCod = Number(rec.internalRow?.cod_amount ?? 0)
                    const carCod = Number(rec.carrierRow?.cod_amount ?? 0)
                    const intFee = Number(rec.internalRow?.shipping_fee ?? 0)
                    const carFee = Number(rec.carrierRow?.shipping_fee ?? 0)
                    const codDelta = rec.internalRow && rec.carrierRow ? carCod - intCod : 0
                    const feeDelta = rec.internalRow && rec.carrierRow ? carFee - intFee : 0

                    return (
                      <TableRow key={rec.id}>
                        <TableCell>
                          <div className="font-mono-code text-xs font-medium text-foreground">
                            {rec.trackingCode || "—"}
                          </div>
                          <div className="font-mono-code text-[11px] text-muted-foreground">
                            {rec.orderCode || "—"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <CarrierBadge carrier={rec.carrier} />
                        </TableCell>
                        <TableCell className="text-xs text-foreground max-w-[180px] truncate">
                          {rec.recipientName || "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono-code text-xs whitespace-nowrap">
                          <div>{rec.internalRow ? formatVnd(intCod, locale) : "—"}</div>
                          <div
                            className={
                              codDelta < 0
                                ? "text-destructive font-medium"
                                : codDelta > 0
                                  ? "text-warning font-medium"
                                  : "text-muted-foreground"
                            }
                          >
                            {rec.carrierRow ? formatVnd(carCod, locale) : "—"}
                            {codDelta !== 0 && (
                              <span className="ml-1 text-[10px]">({formatSignedVnd(codDelta, locale)})</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono-code text-xs whitespace-nowrap">
                          <div>{rec.internalRow ? formatVnd(intFee, locale) : "—"}</div>
                          <div
                            className={
                              feeDelta > 0
                                ? "text-warning font-medium"
                                : feeDelta < 0
                                  ? "text-success font-medium"
                                  : "text-muted-foreground"
                            }
                          >
                            {rec.carrierRow ? formatVnd(carFee, locale) : "—"}
                            {feeDelta !== 0 && (
                              <span className="ml-1 text-[10px]">({formatSignedVnd(feeDelta, locale)})</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              rec.status === "matched"
                                ? "success"
                                : rec.status === "matched_with_tolerance"
                                  ? "warning"
                                  : "destructive"
                            }
                          >
                            {t.recordStatus[rec.status]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {rec.issues.length === 0 ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {rec.issues.map((iss) => (
                                <button
                                  key={iss.id}
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/exceptions?q=${encodeURIComponent(rec.trackingCode || rec.orderCode || "")}`
                                    )
                                  }
                                  className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                                >
                                  <Badge variant={isToleranceIssue(iss) ? "warning" : "destructive"}>
                                    {t.issueTypes[iss.issueType].label}
                                  </Badge>
                                </button>
                              ))}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
          <TablePagination
            totalItems={filteredRecords.length}
            currentPage={safePage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            testIdPrefix="dashboard-orders"
          />
        </CardContent>
      </Card>
    </div>
  )
}
