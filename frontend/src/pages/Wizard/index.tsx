import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useImportStore } from "@/store/importStore"
import { UploadZone } from "@/components/import/UploadZone"
import { DataPreview } from "@/components/import/DataPreview"
import { ColumnMappingStudio } from "@/components/import/ColumnMappingStudio"
import { ClientImportAdapter } from "@/domain/import/ClientImportAdapter"
import { getStandardFields } from "@/domain/import/columnInference"
import type { CarrierCode } from "@/domain/import/normalization"
import { summarizeReconciliation, type ReconRecord, type RuleConfig } from "@/domain/reconciliation/engine"
import type { DemoPresetId } from "@/domain/demo/demoDatasets"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { formatTemplate, formatVnd, useI18n } from "@/i18n/useI18n"

export function Wizard() {
  const { locale, t } = useI18n()
  const navigate = useNavigate()
  const store = useImportStore()

  const [currentStep, setCurrentStep] = useState(0)
  const [runName, setRunName] = useState("")
  const [carrierHint, setCarrierHint] = useState<CarrierCode | "auto">("auto")
  const [codTol, setCodTol] = useState(String(store.ruleConfig.tolerance.cod))
  const [feeTol, setFeeTol] = useState(String(store.ruleConfig.tolerance.shippingFee))
  const [surchargeTol, setSurchargeTol] = useState(String(store.ruleConfig.tolerance.surcharge))
  const [weightTol, setWeightTol] = useState(String(store.ruleConfig.tolerance.weightGrams))

  const [isRunning, setIsRunning] = useState(false)
  const [completedRecords, setCompletedRecords] = useState<ReconRecord[] | null>(null)
  const [loadingSampleIntoWizard, setLoadingSampleIntoWizard] = useState(false)

  const steps = [
    { id: 1, title: t.wizard.step1 },
    { id: 2, title: t.wizard.step2 },
    { id: 3, title: t.wizard.step3 },
    { id: 4, title: t.wizard.step4 },
  ]

  const parseFileIntoRole = async (role: "internal" | "carrier", file: File) => {
    store.setFile(role, file)
    store.setIsProcessing(role, true)
    store.setError(role, null)

    try {
      const adapter = new ClientImportAdapter()
      const result = await adapter.parsePreview(file, role, (p) => store.setProgress(role, p))
      store.setParseResult(role, result)
      store.autoMap(role, result.schema.inferences)
      store.setIsProcessing(role, false)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to parse file"
      store.setError(role, message)
      store.addToast(message, "error")
    }
  }

  const handleLoadQuickDemo = (preset: DemoPresetId) => {
    const run = store.loadDemoPreset(preset)
    store.addToast(formatTemplate(t.toasts.demoLoaded, { name: run.name }), "success")
    navigate("/")
  }

  const handleLoadSamplesIntoMapper = async (carrierSample: "ghn" | "ghtk" | "vtp" | "combined") => {
    if (loadingSampleIntoWizard) return
    setLoadingSampleIntoWizard(true)
    try {
      const carrierUrls: Record<typeof carrierSample, { url: string; name: string; hint: CarrierCode | "auto" }> = {
        ghn: { url: "/samples/ghn_statement.csv", name: "ghn_statement.csv", hint: "GHN" },
        ghtk: { url: "/samples/ghtk_statement.csv", name: "ghtk_statement.csv", hint: "GHTK" },
        vtp: { url: "/samples/viettelpost_statement.xlsx", name: "viettelpost_statement.xlsx", hint: "ViettelPost" },
        combined: { url: "/samples/carrier_statement_sample.csv", name: "carrier_statement_sample.csv", hint: "auto" },
      }
      const target = carrierUrls[carrierSample]
      const [intRes, carRes] = await Promise.all([
        fetch("/samples/internal_data_sample.xlsx"),
        fetch(target.url),
      ])
      if (!intRes.ok || !carRes.ok) {
        throw new Error("Could not load bundled sample files")
      }
      const [intBlob, carBlob] = await Promise.all([intRes.blob(), carRes.blob()])
      const intFile = new File([intBlob], "internal_data_sample.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })
      const carFile = new File([carBlob], target.name, {
        type: target.name.endsWith(".csv")
          ? "text/csv"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })

      setCarrierHint(target.hint)
      await Promise.all([
        parseFileIntoRole("internal", intFile),
        parseFileIntoRole("carrier", carFile),
      ])
      setCurrentStep(1)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load samples"
      store.addToast(message, "error")
    } finally {
      setLoadingSampleIntoWizard(false)
    }
  }

  const hasMissingRequired = (role: "internal" | "carrier"): boolean => {
    const standard = getStandardFields(role)
    const used = new Set(store[role].mappings.map((m) => m.targetField).filter(Boolean))
    return standard.some((f) => f.required && !used.has(f.id))
  }

  const buildRuleConfig = (): RuleConfig => ({
    tolerance: {
      cod: Math.max(0, Number(codTol) || 0),
      shippingFee: Math.max(0, Number(feeTol) || 0),
      surcharge: Math.max(0, Number(surchargeTol) || 0),
      weightGrams: Math.max(0, Number(weightTol) || 0),
      weightPercent: store.ruleConfig.tolerance.weightPercent,
      deliveryDateDays: store.ruleConfig.tolerance.deliveryDateDays,
    },
    defaultCarrier: carrierHint === "auto" ? undefined : carrierHint,
  })

  const executeReconciliation = async () => {
    if (!store.internal.file || !store.carrier.file || isRunning) return
    setIsRunning(true)
    setCompletedRecords(null)

    try {
      const ruleConfig = buildRuleConfig()
      const adapter = new ClientImportAdapter()
      const results = await adapter.runReconciliation(
        store.internal.file,
        store.carrier.file,
        store.internal.mappings,
        store.carrier.mappings,
        ruleConfig
      )

      const label =
        runName.trim() ||
        `${t.wizard.defaultRunName} · ${store.carrier.file.name.replace(/\.(csv|xlsx|xls)$/i, "")}`
      const carrierSet = Array.from(new Set(results.map((r) => r.carrier)))
      const carrierLabel =
        carrierHint !== "auto"
          ? carrierHint
          : carrierSet.length > 0
            ? carrierSet.join(" + ")
            : "Custom"

      store.saveUploadedRun({
        name: label,
        carrierLabel,
        internalFileName: store.internal.file.name,
        carrierFileName: store.carrier.file.name,
        ruleConfig,
        records: results,
      })

      setCompletedRecords(results)
      store.addToast(formatTemplate(t.toasts.reconciliationDone, { count: results.length }), "success")
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error"
      store.addToast(formatTemplate(t.toasts.reconciliationError, { message }), "error")
    } finally {
      setIsRunning(false)
    }
  }

  const canContinueStep0 =
    Boolean(store.internal.file && store.internal.parseResult && !store.internal.isProcessing && !store.internal.error) &&
    Boolean(store.carrier.file && store.carrier.parseResult && !store.carrier.isProcessing && !store.carrier.error)

  const canContinueStep1 = !hasMissingRequired("internal")
  const canContinueStep2 = !hasMissingRequired("carrier")

  const handleNext = () => {
    if (currentStep === 0 && canContinueStep0) setCurrentStep(1)
    else if (currentStep === 1 && canContinueStep1) setCurrentStep(2)
    else if (currentStep === 2 && canContinueStep2) setCurrentStep(3)
  }

  const handleBack = () => {
    if (currentStep > 0 && !isRunning) {
      setCurrentStep((s) => s - 1)
    }
  }

  const completedSummary = completedRecords ? summarizeReconciliation(completedRecords) : null

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.wizard.title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t.wizard.subtitle}</p>
      </div>

      {/* Responsive 4-Step Progress Bar */}
      <nav aria-label="Reconciliation steps">
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {steps.map((step, idx) => {
            const isActive = idx === currentStep
            const isDone = idx < currentStep || (idx === 3 && completedRecords !== null)
            return (
              <li
                key={step.id}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors duration-150",
                  isActive
                    ? "border-primary bg-primary/8 text-primary"
                    : isDone
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-border bg-card text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "h-6 w-6 rounded-full flex items-center justify-center text-xs font-mono-code shrink-0",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : isDone
                        ? "bg-emerald-700 text-white"
                        : "bg-secondary text-muted-foreground"
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : step.id}
                </span>
                <span className="truncate">{step.title}</span>
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Main Step Card */}
      <Card>
        <CardContent className="p-5 sm:p-7 space-y-6">
          {/* STEP 1: Setup, Rules & Upload */}
          {currentStep === 0 && (
            <div className="space-y-6">
              {/* Quick Demo Banner */}
              <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Sparkles className="h-4 w-4 text-primary shrink-0" />
                    <span>{t.wizard.quickDemoBannerTitle}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{t.wizard.quickDemoBannerDesc}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button size="sm" onClick={() => handleLoadQuickDemo("multi")}>
                    {t.dashboard.presetMulti}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={loadingSampleIntoWizard}
                    onClick={() => handleLoadSamplesIntoMapper("ghn")}
                  >
                    {loadingSampleIntoWizard && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {t.dashboard.presetGhn} → {t.wizard.step2}
                  </Button>
                </div>
              </div>

              {/* Dual Upload Dropzones */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <UploadZone
                  id="upload-internal-file"
                  title={t.wizard.uploadInternalTitle}
                  description={t.wizard.uploadInternalDesc}
                  file={store.internal.file}
                  isProcessing={store.internal.isProcessing}
                  progress={store.internal.progress}
                  error={store.internal.error}
                  onFileSelect={(file) => parseFileIntoRole("internal", file)}
                  onReset={() => store.reset("internal")}
                  onValidationError={(msg) => store.addToast(msg, "error")}
                />

                <UploadZone
                  id="upload-carrier-file"
                  title={t.wizard.uploadCarrierTitle}
                  description={t.wizard.uploadCarrierDesc}
                  file={store.carrier.file}
                  isProcessing={store.carrier.isProcessing}
                  progress={store.carrier.progress}
                  error={store.carrier.error}
                  onFileSelect={(file) => parseFileIntoRole("carrier", file)}
                  onReset={() => store.reset("carrier")}
                  onValidationError={(msg) => store.addToast(msg, "error")}
                />
              </div>

              {/* Downloadable Sample Links */}
              <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-muted-foreground font-medium">
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.wizard.downloadSamplesLabel}:</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <a
                    href="/samples/internal_data_sample.xlsx"
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleInternal}
                  </a>
                  <a
                    href="/samples/ghn_statement.csv"
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleGhn}
                  </a>
                  <a
                    href="/samples/ghtk_statement.csv"
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleGhtk}
                  </a>
                  <a
                    href="/samples/viettelpost_statement.xlsx"
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleVtp}
                  </a>
                  <a
                    href="/samples/carrier_statement_sample.csv"
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleCombined}
                  </a>
                </div>
              </div>

              {/* Session & Tolerance Rules */}
              <div className="pt-4 border-t border-border space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">{t.wizard.setupTitle}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{t.wizard.setupDesc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="wizard-run-name" className="text-xs font-medium text-foreground block">
                      {t.wizard.runNameLabel}
                    </label>
                    <Input
                      id="wizard-run-name"
                      value={runName}
                      onChange={(e) => setRunName(e.target.value)}
                      placeholder={t.wizard.runNamePlaceholder}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-carrier-hint" className="text-xs font-medium text-foreground block">
                      {t.wizard.carrierPresetLabel}
                    </label>
                    <select
                      id="wizard-carrier-hint"
                      value={carrierHint}
                      onChange={(e) => setCarrierHint(e.target.value as CarrierCode | "auto")}
                      className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="auto">{t.wizard.carrierAuto}</option>
                      <option value="GHN">GHN</option>
                      <option value="GHTK">GHTK</option>
                      <option value="ViettelPost">ViettelPost</option>
                      <option value="Other">{t.carriers.Other}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-cod-tol" className="text-xs font-medium text-foreground block">
                      {t.wizard.codToleranceLabel}
                    </label>
                    <Input
                      id="wizard-cod-tol"
                      type="number"
                      min={0}
                      step={1000}
                      value={codTol}
                      onChange={(e) => setCodTol(e.target.value)}
                      className="font-mono-code"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-fee-tol" className="text-xs font-medium text-foreground block">
                      {t.wizard.feeToleranceLabel}
                    </label>
                    <Input
                      id="wizard-fee-tol"
                      type="number"
                      min={0}
                      step={1000}
                      value={feeTol}
                      onChange={(e) => setFeeTol(e.target.value)}
                      className="font-mono-code"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-surcharge-tol" className="text-xs font-medium text-foreground block">
                      {t.wizard.surchargeToleranceLabel}
                    </label>
                    <Input
                      id="wizard-surcharge-tol"
                      type="number"
                      min={0}
                      step={1000}
                      value={surchargeTol}
                      onChange={(e) => setSurchargeTol(e.target.value)}
                      className="font-mono-code"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-weight-tol" className="text-xs font-medium text-foreground block">
                      {t.wizard.weightToleranceLabel}
                    </label>
                    <Input
                      id="wizard-weight-tol"
                      type="number"
                      min={0}
                      step={50}
                      value={weightTol}
                      onChange={(e) => setWeightTol(e.target.value)}
                      className="font-mono-code"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Internal Column Mapping */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <ColumnMappingStudio
                sourceType="internal"
                parseResult={store.internal.parseResult}
                mappings={store.internal.mappings}
                onUpdateMapping={(col, target) => store.updateMapping("internal", col, target)}
              />
              {store.internal.parseResult && (
                <div className="pt-5 border-t border-border">
                  <DataPreview parseResult={store.internal.parseResult} />
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Carrier Column Mapping */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <ColumnMappingStudio
                sourceType="carrier"
                parseResult={store.carrier.parseResult}
                mappings={store.carrier.mappings}
                onUpdateMapping={(col, target) => store.updateMapping("carrier", col, target)}
              />
              {store.carrier.parseResult && (
                <div className="pt-5 border-t border-border">
                  <DataPreview parseResult={store.carrier.parseResult} />
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Run & Summary */}
          {currentStep === 3 && (
            <div className="py-4 space-y-6">
              {!isRunning && !completedSummary && (
                <div className="max-w-2xl mx-auto text-center space-y-5 py-4">
                  <div className="space-y-2">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground">
                      {t.wizard.runSectionTitle}
                    </h2>
                    <p className="text-sm text-muted-foreground">{t.wizard.runSectionDesc}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                      <div className="text-xs text-muted-foreground">{t.wizard.uploadInternalTitle}</div>
                      <div className="text-sm font-medium text-foreground truncate">
                        {store.internal.file?.name}
                      </div>
                      <div className="text-xs font-mono-code text-muted-foreground">
                        {store.internal.parseResult?.totalRows.toLocaleString()} {t.wizard.previewRowsLabel.toLowerCase()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                      <div className="text-xs text-muted-foreground">{t.wizard.uploadCarrierTitle}</div>
                      <div className="text-sm font-medium text-foreground truncate">
                        {store.carrier.file?.name}
                      </div>
                      <div className="text-xs font-mono-code text-muted-foreground">
                        {store.carrier.parseResult?.totalRows.toLocaleString()} {t.wizard.previewRowsLabel.toLowerCase()}
                      </div>
                    </div>
                  </div>

                  <Button size="lg" data-testid="run-reconciliation-btn" onClick={executeReconciliation}>
                    <Play className="h-4 w-4" />
                    {t.wizard.runButton}
                  </Button>
                </div>
              )}

              {isRunning && (
                <div className="max-w-md mx-auto text-center py-10 space-y-4">
                  <Loader2 className="h-9 w-9 text-primary animate-spin mx-auto" />
                  <h2 className="text-lg font-semibold text-foreground">{t.wizard.runningTitle}</h2>
                  <p className="text-sm text-muted-foreground">{t.wizard.runningDesc}</p>
                </div>
              )}

              {!isRunning && completedSummary && (
                <div className="max-w-3xl mx-auto space-y-6">
                  <div className="text-center space-y-2">
                    <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h2 className="text-xl font-semibold text-foreground">{t.wizard.completedTitle}</h2>
                    <p className="text-sm text-muted-foreground">{t.wizard.completedDesc}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="text-xs text-muted-foreground">{t.dashboard.kpiTotalOrders}</div>
                      <div className="text-xl font-semibold font-mono-code mt-1">
                        {completedSummary.totalOrders}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="text-xs text-muted-foreground">{t.dashboard.kpiMatchRate}</div>
                      <div className="text-xl font-semibold font-mono-code text-primary mt-1">
                        {completedSummary.matchRate}%
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="text-xs text-muted-foreground">{t.dashboard.kpiExceptionOrders}</div>
                      <div className="text-xl font-semibold font-mono-code text-destructive mt-1">
                        {completedSummary.exceptionOrders}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="text-xs text-muted-foreground">{t.dashboard.kpiTotalVariance}</div>
                      <div className="text-xl font-semibold font-mono-code text-destructive mt-1">
                        {formatVnd(completedSummary.totalFinancialVariance, locale)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <Button size="lg" onClick={() => navigate("/exceptions")}>
                      {t.wizard.openExceptions}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button size="lg" variant="outline" onClick={() => navigate("/")}>
                      {t.wizard.openDashboard}
                    </Button>
                    <Button
                      size="lg"
                      variant="ghost"
                      onClick={() => {
                        store.resetWizardFiles()
                        setCompletedRecords(null)
                        setRunName("")
                        setCurrentStep(0)
                      }}
                    >
                      {t.wizard.startAnother}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Step Navigation */}
          {!(currentStep === 3 && completedSummary) && (
            <div className="pt-5 border-t border-border flex items-center justify-between gap-3">
              <Button variant="outline" onClick={handleBack} disabled={currentStep === 0 || isRunning}>
                <ChevronLeft className="h-4 w-4" />
                {t.wizard.back}
              </Button>

              {currentStep < 3 && (
                <Button
                  data-testid="wizard-continue-btn"
                  onClick={handleNext}
                  disabled={
                    (currentStep === 0 && !canContinueStep0) ||
                    (currentStep === 1 && !canContinueStep1) ||
                    (currentStep === 2 && !canContinueStep2)
                  }
                >
                  {t.wizard.continue}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
