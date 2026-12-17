import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  FolderOpen,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useImportStore } from "@/store/importStore"
import { DEFAULT_RULE_CONFIG, summarizeReconciliation } from "@/domain/reconciliation/engine"
import { formatDateTime, formatTemplate, formatVnd, useI18n } from "@/i18n/useI18n"

export function HistoryPage() {
  const { locale, t } = useI18n()
  const navigate = useNavigate()

  const runs = useImportStore((state) => state.runs)
  const activeRunId = useImportStore((state) => state.activeRunId)
  const ruleConfig = useImportStore((state) => state.ruleConfig)
  const mappingProfiles = useImportStore((state) => state.mappingProfiles)
  const storageWarning = useImportStore((state) => state.storageWarning)
  const selectRun = useImportStore((state) => state.selectRun)
  const deleteRun = useImportStore((state) => state.deleteRun)
  const deleteMappingProfile = useImportStore((state) => state.deleteMappingProfile)
  const clearAllSessions = useImportStore((state) => state.clearAllSessions)
  const updateRuleConfig = useImportStore((state) => state.updateRuleConfig)
  const resetRuleConfig = useImportStore((state) => state.resetRuleConfig)
  const addToast = useImportStore((state) => state.addToast)

  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [cod, setCod] = useState(String(ruleConfig.tolerance.cod))
  const [shippingFee, setShippingFee] = useState(String(ruleConfig.tolerance.shippingFee))
  const [surcharge, setSurcharge] = useState(String(ruleConfig.tolerance.surcharge))
  const [weightGrams, setWeightGrams] = useState(String(ruleConfig.tolerance.weightGrams))
  const [weightPercent, setWeightPercent] = useState(
    String(Math.round(ruleConfig.tolerance.weightPercent * 100))
  )
  const [deliveryDateDays, setDeliveryDateDays] = useState(
    String(ruleConfig.tolerance.deliveryDateDays)
  )

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault()
    updateRuleConfig({
      ...ruleConfig,
      tolerance: {
        cod: Math.max(0, Number(cod) || 0),
        shippingFee: Math.max(0, Number(shippingFee) || 0),
        surcharge: Math.max(0, Number(surcharge) || 0),
        weightGrams: Math.max(0, Number(weightGrams) || 0),
        weightPercent: Math.max(0, Math.min(100, Number(weightPercent) || 0)) / 100,
        deliveryDateDays: Math.max(0, Number(deliveryDateDays) || 0),
      },
    })
    addToast(t.toasts.rulesSaved, "success")
  }

  const handleResetRules = () => {
    resetRuleConfig()
    setCod(String(DEFAULT_RULE_CONFIG.tolerance.cod))
    setShippingFee(String(DEFAULT_RULE_CONFIG.tolerance.shippingFee))
    setSurcharge(String(DEFAULT_RULE_CONFIG.tolerance.surcharge))
    setWeightGrams(String(DEFAULT_RULE_CONFIG.tolerance.weightGrams))
    setWeightPercent(String(Math.round(DEFAULT_RULE_CONFIG.tolerance.weightPercent * 100)))
    setDeliveryDateDays(String(DEFAULT_RULE_CONFIG.tolerance.deliveryDateDays))
    addToast(t.toasts.rulesReset, "info")
  }

  const handleClearAll = () => {
    clearAllSessions()
    setConfirmClearOpen(false)
    addToast(t.toasts.sessionsCleared, "info")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.history.title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t.history.subtitle}</p>
      </div>

      {storageWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{t.toasts.storagePersistWarning}</span>
        </div>
      )}

      {/* Saved Runs History */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>{t.history.runsTitle}</CardTitle>
              <CardDescription>{t.history.runsSubtitle}</CardDescription>
            </div>
            {runs.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive border-red-200 hover:bg-red-50 hover:text-red-800"
                onClick={() => setConfirmClearOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.history.clearAllSessions}
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {runs.length === 0 ? (
            <div className="p-8 text-center border-t border-border space-y-2">
              <div className="text-sm font-medium text-foreground">{t.history.noRunsTitle}</div>
              <p className="text-xs text-muted-foreground">{t.history.noRunsDesc}</p>
            </div>
          ) : (
            <div className="border-t border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.history.colRun}</TableHead>
                    <TableHead>{t.history.colSource}</TableHead>
                    <TableHead className="text-right">{t.history.colOrders}</TableHead>
                    <TableHead className="text-right">{t.history.colMatchRate}</TableHead>
                    <TableHead className="text-right">{t.history.colVariance}</TableHead>
                    <TableHead className="text-right">{t.history.colResolved}</TableHead>
                    <TableHead className="text-right">{t.history.colActions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runs.map((run) => {
                    const summary = summarizeReconciliation(run.records, run.resolutions)
                    const isActive = run.id === activeRunId
                    return (
                      <TableRow key={run.id} className={isActive ? "bg-primary/5" : undefined}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground text-sm">{run.name}</span>
                            {isActive && (
                              <Badge variant="success">
                                <CheckCircle2 className="h-3 w-3" />
                                {t.history.activeBadge}
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs font-mono-code text-muted-foreground mt-0.5">
                            {formatDateTime(run.createdAt, locale)}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Badge variant={run.sourceType === "demo" ? "info" : "secondary"}>
                              {run.sourceType === "demo" ? t.history.demoBadge : t.history.uploadBadge}
                            </Badge>
                            <span className="text-xs font-medium text-foreground">{run.carrierLabel}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground font-mono-code mt-0.5 truncate max-w-[220px]">
                            {run.internalFileName} · {run.carrierFileName}
                          </div>
                        </TableCell>

                        <TableCell className="text-right font-mono-code text-xs">
                          {summary.totalOrders}
                        </TableCell>

                        <TableCell className="text-right font-mono-code text-xs text-primary font-medium">
                          {summary.matchRate}%
                        </TableCell>

                        <TableCell className="text-right font-mono-code text-xs text-destructive whitespace-nowrap">
                          {formatVnd(summary.totalFinancialVariance, locale)}
                        </TableCell>

                        <TableCell className="text-right font-mono-code text-xs text-muted-foreground">
                          {summary.resolutionCounts.resolved}/{summary.resolutionCounts.total}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant={isActive ? "secondary" : "outline"}
                              onClick={() => {
                                selectRun(run.id)
                                addToast(formatTemplate(t.toasts.runSwitched, { name: run.name }), "info")
                                navigate("/")
                              }}
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              {t.history.activateRun}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`${t.history.deleteRun} ${run.name}`}
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                deleteRun(run.id)
                                addToast(t.toasts.runDeleted, "info")
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Saved Column Mapping Profiles */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-primary" />
            <CardTitle>{t.history.profilesSectionTitle}</CardTitle>
          </div>
          <CardDescription>{t.history.profilesSectionSubtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          {mappingProfiles.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t.history.noProfilesDesc}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {mappingProfiles.map((profile) => {
                const mappedCount = profile.mappings.filter((m) => Boolean(m.targetField)).length
                return (
                  <div
                    key={profile.id}
                    className="rounded-xl border border-border bg-muted/20 p-3.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {profile.name}
                        </span>
                        <Badge variant={profile.sourceType === "internal" ? "secondary" : "info"}>
                          {profile.sourceType === "internal"
                            ? t.history.profileTypeInternal
                            : t.history.profileTypeCarrier}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono-code">
                        {formatTemplate(t.history.profileFieldsMapped, { count: mappedCount })} ·{" "}
                        {formatDateTime(profile.updatedAt, locale)}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`${t.wizard.deleteProfileAria} ${profile.name}`}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => {
                        deleteMappingProfile(profile.id)
                        addToast(t.toasts.profileDeleted, "info")
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Default Tolerance Rules */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <CardTitle>{t.history.rulesTitle}</CardTitle>
          </div>
          <CardDescription>{t.history.rulesSubtitle}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSaveRules} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="rule-cod" className="text-xs font-medium text-foreground block">
                  {t.wizard.codToleranceLabel}
                </label>
                <Input
                  id="rule-cod"
                  type="number"
                  min={0}
                  step={1}
                  value={cod}
                  onChange={(e) => setCod(e.target.value)}
                  className="font-mono-code"
                />
                <p className="text-xs text-muted-foreground">{t.history.codToleranceHelp}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rule-fee" className="text-xs font-medium text-foreground block">
                  {t.wizard.feeToleranceLabel}
                </label>
                <Input
                  id="rule-fee"
                  type="number"
                  min={0}
                  step={1}
                  value={shippingFee}
                  onChange={(e) => setShippingFee(e.target.value)}
                  className="font-mono-code"
                />
                <p className="text-xs text-muted-foreground">{t.history.feeToleranceHelp}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rule-surcharge" className="text-xs font-medium text-foreground block">
                  {t.wizard.surchargeToleranceLabel}
                </label>
                <Input
                  id="rule-surcharge"
                  type="number"
                  min={0}
                  step={1}
                  value={surcharge}
                  onChange={(e) => setSurcharge(e.target.value)}
                  className="font-mono-code"
                />
                <p className="text-xs text-muted-foreground">{t.history.surchargeToleranceHelp}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rule-weight-g" className="text-xs font-medium text-foreground block">
                  {t.history.weightGramsLabel}
                </label>
                <Input
                  id="rule-weight-g"
                  type="number"
                  min={0}
                  step={1}
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="font-mono-code"
                />
                <p className="text-xs text-muted-foreground">{t.history.weightGramsHelp}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rule-weight-pct" className="text-xs font-medium text-foreground block">
                  {t.history.weightPercentLabel}
                </label>
                <Input
                  id="rule-weight-pct"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={weightPercent}
                  onChange={(e) => setWeightPercent(e.target.value)}
                  className="font-mono-code"
                />
                <p className="text-xs text-muted-foreground">{t.history.weightPercentHelp}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rule-delivery-days" className="text-xs font-medium text-foreground block">
                  {t.history.deliveryDateDaysLabel}
                </label>
                <Input
                  id="rule-delivery-days"
                  type="number"
                  min={0}
                  step={1}
                  value={deliveryDateDays}
                  onChange={(e) => setDeliveryDateDays(e.target.value)}
                  className="font-mono-code"
                />
                <p className="text-xs text-muted-foreground">{t.history.deliveryDateDaysHelp}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{t.history.rulesSavedNotice}</span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleResetRules}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.history.resetRules}
                </Button>
                <Button type="submit" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  {t.history.saveRules}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Clear All Confirmation Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-label={t.history.clearConfirmTitle}
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-card shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-foreground">{t.history.clearConfirmTitle}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{t.history.clearConfirmDesc}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmClearOpen(false)}>
                {t.history.cancel}
              </Button>
              <Button variant="destructive" size="sm" onClick={handleClearAll}>
                {t.history.confirmClear}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
