import type { IssueCategory, ReconciliationSummary } from "@/domain/reconciliation/engine"
import type { CarrierCode } from "@/domain/import/normalization"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CarrierBadge } from "@/components/ui/CarrierBadge"
import { useI18n, formatSignedVnd, formatVnd } from "@/i18n/useI18n"
import { cn } from "@/lib/utils"

interface ReconciliationBreakdownProps {
  summary: ReconciliationSummary
  selectedCarrier: CarrierCode | "all"
  onSelectCarrier: (carrier: CarrierCode | "all") => void
  onSelectCategory: (category: IssueCategory) => void
}

const CATEGORY_ORDER: IssueCategory[] = [
  "cod",
  "fee",
  "missing_carrier",
  "missing_internal",
  "status",
  "weight",
  "duplicate",
]

export function ReconciliationBreakdown({
  summary,
  selectedCarrier,
  onSelectCarrier,
  onSelectCategory,
}: ReconciliationBreakdownProps) {
  const { locale, t } = useI18n()

  const total = Math.max(1, summary.totalOrders)
  const matchedPct = (summary.matchedOrders / total) * 100
  const tolerancePct = (summary.matchedWithToleranceOrders / total) * 100
  const exceptionPct = (summary.exceptionOrders / total) * 100

  const activeCategories = CATEGORY_ORDER
    .map((cat) => ({ category: cat, count: summary.categoryCounts[cat] }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)

  const maxCategoryCount = Math.max(1, ...activeCategories.map((c) => c.count))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Main Chart Card (7 cols): Distribution Bar + Carrier Breakdown */}
      <Card className="lg:col-span-7 flex flex-col">
        <CardHeader className="pb-4">
          <CardTitle>{t.dashboard.breakdownTitle}</CardTitle>
          <CardDescription>{t.dashboard.breakdownSubtitle}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 flex-1">
          {/* Stacked Horizontal Distribution Bar */}
          <div className="space-y-3">
            <div
              className="h-3.5 w-full rounded-md overflow-hidden bg-secondary flex"
              role="img"
              aria-label={`${t.dashboard.matchedExact}: ${summary.matchedOrders}, ${t.dashboard.matchedTolerance}: ${summary.matchedWithToleranceOrders}, ${t.dashboard.exceptionsLabel}: ${summary.exceptionOrders}`}
            >
              {matchedPct > 0 && (
                <div
                  className="h-full bg-emerald-700"
                  style={{ width: `${matchedPct}%` }}
                />
              )}
              {tolerancePct > 0 && (
                <div
                  className="h-full bg-amber-600"
                  style={{ width: `${tolerancePct}%` }}
                />
              )}
              {exceptionPct > 0 && (
                <div
                  className="h-full bg-red-700"
                  style={{ width: `${exceptionPct}%` }}
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-border/80 bg-muted/30 p-2.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-emerald-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.matchedExact}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-base font-semibold tabular-nums text-foreground">
                    {summary.matchedOrders}
                  </span>
                  <span className="font-mono-code text-[11px] text-muted-foreground">
                    {Math.round(matchedPct)}%
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-muted/30 p-2.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-amber-600 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.matchedTolerance}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-base font-semibold tabular-nums text-foreground">
                    {summary.matchedWithToleranceOrders}
                  </span>
                  <span className="font-mono-code text-[11px] text-muted-foreground">
                    {summary.toleranceVariance > 0 ? formatVnd(summary.toleranceVariance, locale) : `${Math.round(tolerancePct)}%`}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-muted/30 p-2.5">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-red-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.exceptionsLabel}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-base font-semibold tabular-nums text-destructive">
                    {summary.exceptionOrders}
                  </span>
                  <span className="font-mono-code text-[11px] text-muted-foreground">
                    {Math.round(exceptionPct)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Carrier Comparison Table */}
          <div className="pt-4 border-t border-border space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-foreground">{t.dashboard.carrierComparisonTitle}</h4>
              <p className="text-xs text-muted-foreground">{t.dashboard.carrierComparisonSubtitle}</p>
            </div>

            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pr-3 text-left font-medium">{t.dashboard.colCarrier}</th>
                    <th className="py-2 px-2 text-right font-medium">{t.dashboard.colOrders}</th>
                    <th className="py-2 px-2 text-left font-medium min-w-[96px]">{t.dashboard.colMatchRate}</th>
                    <th className="py-2 px-2 text-right font-medium">{t.dashboard.colExceptions}</th>
                    <th className="py-2 pl-2 text-right font-medium">{t.dashboard.colCodVariance}</th>
                    <th className="py-2 pl-2 text-right font-medium">{t.dashboard.colRemittanceVariance}</th>
                    <th className="py-2 pl-2 text-right font-medium">{t.dashboard.colFeeVariance}</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.carrierBreakdown.map((row) => {
                    const isSelected = selectedCarrier === row.carrier
                    return (
                      <tr
                        key={row.carrier}
                        onClick={() => onSelectCarrier(isSelected ? "all" : row.carrier)}
                        className={cn(
                          "border-b border-border/60 last:border-0 cursor-pointer transition-colors duration-150",
                          isSelected ? "bg-primary/8" : "hover:bg-muted/50"
                        )}
                      >
                        <td className="py-2.5 pr-3">
                          <CarrierBadge carrier={row.carrier} />
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-code text-foreground">
                          {row.total}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full"
                                style={{ width: `${row.matchRate}%` }}
                              />
                            </div>
                            <span className="font-mono-code text-foreground w-10 text-right">
                              {row.matchRate}%
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono-code">
                          <span className={row.exceptions > 0 ? "text-destructive font-medium" : "text-muted-foreground"}>
                            {row.exceptions}
                          </span>
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pl-2 text-right font-mono-code whitespace-nowrap",
                            row.netCodVariance < 0
                              ? "text-destructive font-medium"
                              : row.netCodVariance > 0
                                ? "text-warning font-medium"
                                : "text-muted-foreground"
                          )}
                        >
                          {row.netCodVariance !== 0 ? formatSignedVnd(row.netCodVariance, locale) : formatVnd(0, locale)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pl-2 text-right font-mono-code whitespace-nowrap",
                            row.netRemittanceVariance < 0
                              ? "text-destructive font-medium"
                              : row.netRemittanceVariance > 0
                                ? "text-warning font-medium"
                                : "text-muted-foreground"
                          )}
                        >
                          {row.netRemittanceVariance !== 0
                            ? formatSignedVnd(row.netRemittanceVariance, locale)
                            : formatVnd(0, locale)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pl-2 text-right font-mono-code whitespace-nowrap",
                            row.netFeeVariance > 0
                              ? "text-destructive font-medium"
                              : row.netFeeVariance < 0
                                ? "text-success font-medium"
                                : "text-muted-foreground"
                          )}
                        >
                          {row.netFeeVariance !== 0 ? formatSignedVnd(row.netFeeVariance, locale) : formatVnd(0, locale)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted-foreground">{t.dashboard.signedShortfallHint}</p>
          </div>
        </CardContent>
      </Card>

      {/* Secondary Card (5 cols): Ranked Discrepancies by Category */}
      <Card className="lg:col-span-5 flex flex-col">
        <CardHeader className="pb-4">
          <CardTitle>{t.dashboard.discrepancyByTypeTitle}</CardTitle>
          <CardDescription>
            {summary.totalIssues > 0
              ? `${summary.totalIssues} · ${summary.resolutionCounts.resolved} ${t.resolutionStatus.resolved.toLowerCase()}`
              : t.dashboard.noDiscrepancies}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          {activeCategories.length === 0 ? (
            <div className="h-full min-h-[180px] flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
              {t.dashboard.noDiscrepancies}
            </div>
          ) : (
            <div className="space-y-3">
              {activeCategories.map(({ category, count }) => {
                const barWidth = Math.max(8, Math.round((count / maxCategoryCount) * 100))
                const share = summary.totalIssues > 0 ? Math.round((count / summary.totalIssues) * 100) : 0

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className="w-full text-left group rounded-lg p-2 -mx-2 hover:bg-muted/60 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-foreground group-hover:text-primary transition-colors duration-150 truncate">
                        {t.issueCategories[category]}
                      </span>
                      <span className="font-mono-code text-xs text-muted-foreground shrink-0">
                        <strong className="text-foreground font-medium">{count}</strong> ({share}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
