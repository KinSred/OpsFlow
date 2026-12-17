import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertCircle,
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
import { useImportStore, type CarrierFileSession } from "@/store/importStore"
import { UploadZone } from "@/components/import/UploadZone"
import { CarrierBatchUploadZone } from "@/components/import/CarrierBatchUploadZone"
import { DataPreview } from "@/components/import/DataPreview"
import { ColumnMappingStudio } from "@/components/import/ColumnMappingStudio"
import { ClientImportAdapter } from "@/domain/import/ClientImportAdapter"
import { getStandardFields } from "@/domain/import/columnInference"
import { LEGACY_XLS_ERROR_CODE } from "@/domain/import/spreadsheetParser"
import type { ParsePreviewOptions } from "@/domain/import/ImportEngine"
import type { CarrierCode } from "@/domain/import/normalization"
import { summarizeReconciliation, type ReconRecord, type RuleConfig } from "@/domain/reconciliation/engine"
import type { DemoPresetId } from "@/domain/demo/demoDatasets"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { formatTemplate, formatVnd, useI18n } from "@/i18n/useI18n"

const BASE_SAMPLES_URL = `${import.meta.env.BASE_URL}samples/`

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
  const [deliveryDateTol, setDeliveryDateTol] = useState(
    String(store.ruleConfig.tolerance.deliveryDateDays)
  )

  const [isRunning, setIsRunning] = useState(false)
  const [completedRecords, setCompletedRecords] = useState<ReconRecord[] | null>(null)
  const [loadingSampleIntoWizard, setLoadingSampleIntoWizard] = useState(false)

  const steps = [
    { id: 1, title: t.wizard.step1 },
    { id: 2, title: t.wizard.step2 },
    { id: 3, title: t.wizard.step3 },
    { id: 4, title: t.wizard.step4 },
  ]

  const resolveErrorMessage = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : "Failed to parse file"
    return raw === LEGACY_XLS_ERROR_CODE ? t.wizard.legacyXlsError : raw
  }

  const parseInternalFile = async (file: File, options?: ParsePreviewOptions) => {
    if (!options) {
      store.setInternalFile(file)
    }
    store.setInternalProcessing(true)
    store.setInternalError(null)

    try {
      const adapter = new ClientImportAdapter()
      const result = await adapter.parsePreview(
        file,
        "internal",
        (p) => store.setInternalProgress(p),
        options
      )
      store.setInternalParseResult(result)
      store.autoMapInternal(result.schema.inferences)
      store.setInternalProcessing(false)
    } catch (err: unknown) {
      const message = resolveErrorMessage(err)
      store.setInternalError(message)
      store.addToast(message, "error")
    }
  }

  const parseCarrierFileById = async (
    fileId: string,
    file: File,
    options?: ParsePreviewOptions
  ) => {
    store.setCarrierFileProcessing(fileId, true)
    store.setCarrierFileError(fileId, null)

    try {
      const adapter = new ClientImportAdapter()
      const result = await adapter.parsePreview(
        file,
        "carrier",
        (p) => store.setCarrierFileProgress(fileId, p),
        options
      )
      store.setCarrierFileParseResult(fileId, result)
      store.autoMapCarrierFile(fileId, result.schema.inferences)
      store.setCarrierFileProcessing(fileId, false)
    } catch (err: unknown) {
      const message = resolveErrorMessage(err)
      store.setCarrierFileError(fileId, message)
      store.addToast(message, "error")
    }
  }

  const handleAddCarrierFiles = (files: File[]) => {
    for (const file of files) {
      const id = store.addCarrierFile(file)
      void parseCarrierFileById(id, file)
    }
  }

  const handleLoadQuickDemo = (preset: DemoPresetId) => {
    const run = store.loadDemoPreset(preset)
    store.addToast(formatTemplate(t.toasts.demoLoaded, { name: run.name }), "success")
    navigate("/")
  }

  const handleLoadMultiSampleIntoMapper = async () => {
    if (loadingSampleIntoWizard) return
    setLoadingSampleIntoWizard(true)
    try {
      const [intRes, ghnRes, vtpRes] = await Promise.all([
        fetch(`${BASE_SAMPLES_URL}internal_data_sample.xlsx`),
        fetch(`${BASE_SAMPLES_URL}ghn_statement.csv`),
        fetch(`${BASE_SAMPLES_URL}viettelpost_statement.xlsx`),
      ])
      if (!intRes.ok || !ghnRes.ok || !vtpRes.ok) {
        throw new Error("Could not load bundled sample files")
      }
      const [intBlob, ghnBlob, vtpBlob] = await Promise.all([
        intRes.blob(),
        ghnRes.blob(),
        vtpRes.blob(),
      ])
      const intFile = new File([intBlob], "internal_data_sample.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })
      const ghnFile = new File([ghnBlob], "ghn_statement.csv", { type: "text/csv" })
      const vtpFile = new File([vtpBlob], "viettelpost_statement.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })

      store.resetCarrierFiles()
      setCarrierHint("auto")
      const ghnId = store.addCarrierFile(ghnFile)
      const vtpId = store.addCarrierFile(vtpFile)

      await Promise.all([
        parseInternalFile(intFile),
        parseCarrierFileById(ghnId, ghnFile),
        parseCarrierFileById(vtpId, vtpFile),
      ])
      store.setActiveCarrierFile(vtpId)
      setCurrentStep(1)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load samples"
      store.addToast(message, "error")
    } finally {
      setLoadingSampleIntoWizard(false)
    }
  }

  const countMissingRequired = (
    role: "internal" | "carrier",
    mappings: { sourceColumn: string; targetField: string | null }[]
  ): number => {
    const standard = getStandardFields(role)
    const used = new Set(mappings.map((m) => m.targetField).filter(Boolean))
    return standard.filter((f) => f.required && !used.has(f.id)).length
  }

  const activeCarrierSession: CarrierFileSession | null =
    store.carrierFiles.find((f) => f.id === store.activeCarrierFileId) ??
    store.carrierFiles[0] ??
    null

  const buildRuleConfig = (): RuleConfig => ({
    tolerance: {
      cod: Math.max(0, Number(codTol) || 0),
      shippingFee: Math.max(0, Number(feeTol) || 0),
      surcharge: Math.max(0, Number(surchargeTol) || 0),
      weightGrams: Math.max(0, Number(weightTol) || 0),
      weightPercent: store.ruleConfig.tolerance.weightPercent,
      deliveryDateDays: Math.max(0, Number(deliveryDateTol) || 0),
    },
    defaultCarrier: carrierHint === "auto" ? undefined : carrierHint,
  })

  const executeReconciliation = async () => {
    if (!store.internal.file || store.carrierFiles.length === 0 || isRunning) return
    setIsRunning(true)
    setCompletedRecords(null)

    try {
      const ruleConfig = buildRuleConfig()
      const adapter = new ClientImportAdapter()

      const internalInput = {
        file: store.internal.file,
        mappings: store.internal.mappings,
        sheetName: store.internal.selectedSheet,
        headerRowIndex: store.internal.headerRowIndex,
      }

      const carrierInputs = store.carrierFiles.map((cf) => ({
        file: cf.file,
        mappings: cf.mappings,
        sheetName: cf.selectedSheet,
        headerRowIndex: cf.headerRowIndex,
      }))

      const results = await adapter.runReconciliation(internalInput, carrierInputs, ruleConfig)

      const carrierNames = store.carrierFiles.map((cf) => cf.file.name)
      const joinedNames =
        carrierNames.length === 1
          ? carrierNames[0]
          : `${carrierNames[0]} +${carrierNames.length - 1}`

      const label =
        runName.trim() ||
        `${t.wizard.defaultRunName} · ${joinedNames.replace(/\.(csv|xlsx)$/i, "")}`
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
        carrierFileName: joinedNames,
        carrierFileNames: carrierNames,
        ruleConfig,
        records: results,
      })

      setCompletedRecords(results)
      store.addToast(formatTemplate(t.toasts.reconciliationDone, { count: results.length }), "success")
    } catch (err: unknown) {
      const message = resolveErrorMessage(err)
      store.addToast(formatTemplate(t.toasts.reconciliationError, { message }), "error")
    } finally {
      setIsRunning(false)
    }
  }

  const canContinueStep0 =
    Boolean(
      store.internal.file &&
        store.internal.parseResult &&
        !store.internal.isProcessing &&
        !store.internal.error
    ) &&
    store.carrierFiles.length > 0 &&
    store.carrierFiles.every((cf) => Boolean(cf.parseResult) && !cf.isProcessing && !cf.error)

  const canContinueStep1 = countMissingRequired("internal", store.internal.mappings) === 0
  const canContinueStep2 =
    store.carrierFiles.length > 0 &&
    store.carrierFiles.every((cf) => countMissingRequired("carrier", cf.mappings) === 0)

  const totalCarrierRows = store.carrierFiles.reduce(
    (sum, cf) => sum + (cf.parseResult?.totalRows ?? 0),
    0
  )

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

  const handleSaveProfile = (role: "internal" | "carrier", name: string) => {
    const mappings =
      role === "internal" ? store.internal.mappings : (activeCarrierSession?.mappings ?? [])
    const profile = store.saveMappingProfile(name, role, mappings)
    store.addToast(formatTemplate(t.toasts.profileSaved, { name: profile.name }), "success")
  }

  const handleApplyProfile = (role: "internal" | "carrier", profileId: string) => {
    const profile = store.mappingProfiles.find((p) => p.id === profileId)
    if (!profile) return
    const appliedCount = store.applyMappingProfile(role, profileId, activeCarrierSession?.id)
    if (appliedCount > 0) {
      store.addToast(
        formatTemplate(t.toasts.profileApplied, { name: profile.name, count: appliedCount }),
        "success"
      )
    } else {
      store.addToast(formatTemplate(t.toasts.profileNoMatch, { name: profile.name }), "info")
    }
  }

  const handleDeleteProfile = (profileId: string) => {
    store.deleteMappingProfile(profileId)
    store.addToast(t.toasts.profileDeleted, "info")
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
                    data-testid="load-multi-sample-mapper-btn"
                    disabled={loadingSampleIntoWizard}
                    onClick={handleLoadMultiSampleIntoMapper}
                  >
                    {loadingSampleIntoWizard && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {t.wizard.loadMultiSampleToMapper}
                  </Button>
                </div>
              </div>

              {/* Dual Upload Zones (Single Internal + Multi-File Carrier Batch) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <UploadZone
                  id="upload-internal-file"
                  title={t.wizard.uploadInternalTitle}
                  description={t.wizard.uploadInternalDesc}
                  file={store.internal.file}
                  isProcessing={store.internal.isProcessing}
                  progress={store.internal.progress}
                  error={store.internal.error}
                  detectedHeaderRowIndex={store.internal.parseResult?.metadata.detectedHeaderRowIndex}
                  totalRows={store.internal.parseResult?.totalRows}
                  onFileSelect={(file) => void parseInternalFile(file)}
                  onReset={() => store.resetInternal()}
                  onValidationError={(msg) => store.addToast(msg, "error")}
                />

                <CarrierBatchUploadZone
                  id="upload-carrier-file"
                  title={t.wizard.uploadCarrierTitle}
                  description={t.wizard.uploadCarrierDesc}
                  files={store.carrierFiles}
                  onFilesAdd={handleAddCarrierFiles}
                  onFileRemove={(id) => store.removeCarrierFile(id)}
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
                    href={`${BASE_SAMPLES_URL}internal_data_sample.xlsx`}
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleInternal}
                  </a>
                  <a
                    href={`${BASE_SAMPLES_URL}ghn_statement.csv`}
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleGhn}
                  </a>
                  <a
                    href={`${BASE_SAMPLES_URL}ghtk_statement.csv`}
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleGhtk}
                  </a>
                  <a
                    href={`${BASE_SAMPLES_URL}viettelpost_statement.xlsx`}
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleVtp}
                  </a>
                  <a
                    href={`${BASE_SAMPLES_URL}jt_statement.csv`}
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleJt}
                  </a>
                  <a
                    href={`${BASE_SAMPLES_URL}spx_statement.csv`}
                    download
                    className="text-primary hover:underline font-medium"
                  >
                    {t.wizard.sampleSpx}
                  </a>
                  <a
                    href={`${BASE_SAMPLES_URL}carrier_statement_sample.csv`}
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
                      <option value="JT">{t.carriers.JT}</option>
                      <option value="SPX">{t.carriers.SPX}</option>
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
                      step={1}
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
                      step={1}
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
                      step={1}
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
                      step={1}
                      value={weightTol}
                      onChange={(e) => setWeightTol(e.target.value)}
                      className="font-mono-code"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-date-tol" className="text-xs font-medium text-foreground block">
                      {t.wizard.deliveryDateToleranceLabel}
                    </label>
                    <Input
                      id="wizard-date-tol"
                      type="number"
                      min={0}
                      step={1}
                      value={deliveryDateTol}
                      onChange={(e) => setDeliveryDateTol(e.target.value)}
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
                onUpdateMapping={(col, target) => store.updateInternalMapping(col, target)}
                isReparsing={store.internal.isProcessing}
                onChangeSheet={(sheetName) => {
                  if (store.internal.file) {
                    void parseInternalFile(store.internal.file, { sheetName })
                  }
                }}
                onChangeHeaderRow={(headerRowIndex) => {
                  if (store.internal.file) {
                    void parseInternalFile(store.internal.file, {
                      sheetName: store.internal.selectedSheet,
                      headerRowIndex,
                    })
                  }
                }}
                profiles={store.mappingProfiles}
                onSaveProfile={(name) => handleSaveProfile("internal", name)}
                onApplyProfile={(profileId) => handleApplyProfile("internal", profileId)}
                onDeleteProfile={handleDeleteProfile}
              />
              {store.internal.parseResult && (
                <div className="pt-5 border-t border-border">
                  <DataPreview parseResult={store.internal.parseResult} />
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Carrier Column Mapping (Single or Multi-File Tabs) */}
          {currentStep === 2 && (
            <div className="space-y-6">
              {store.carrierFiles.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-border">
                  {store.carrierFiles.map((cf) => {
                    const missing = countMissingRequired("carrier", cf.mappings)
                    const isActive = cf.id === activeCarrierSession?.id
                    return (
                      <button
                        key={cf.id}
                        type="button"
                        data-testid={`carrier-tab-${cf.file.name}`}
                        onClick={() => store.setActiveCarrierFile(cf.id)}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isActive
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card text-foreground hover:bg-accent"
                        )}
                      >
                        <span className="truncate max-w-[180px]">{cf.file.name}</span>
                        {missing === 0 ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-700 font-mono-code text-[11px]">
                            <AlertCircle className="h-3.5 w-3.5" />
                            {formatTemplate(t.wizard.carrierFileTabMissing, { count: missing })}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}

              {activeCarrierSession && (
                <>
                  <ColumnMappingStudio
                    sourceType="carrier"
                    parseResult={activeCarrierSession.parseResult}
                    mappings={activeCarrierSession.mappings}
                    onUpdateMapping={(col, target) =>
                      store.updateCarrierFileMapping(activeCarrierSession.id, col, target)
                    }
                    isReparsing={activeCarrierSession.isProcessing}
                    onChangeSheet={(sheetName) => {
                      void parseCarrierFileById(activeCarrierSession.id, activeCarrierSession.file, {
                        sheetName,
                      })
                    }}
                    onChangeHeaderRow={(headerRowIndex) => {
                      void parseCarrierFileById(activeCarrierSession.id, activeCarrierSession.file, {
                        sheetName: activeCarrierSession.selectedSheet,
                        headerRowIndex,
                      })
                    }}
                    profiles={store.mappingProfiles}
                    onSaveProfile={(name) => handleSaveProfile("carrier", name)}
                    onApplyProfile={(profileId) => handleApplyProfile("carrier", profileId)}
                    onDeleteProfile={handleDeleteProfile}
                  />
                  {activeCarrierSession.parseResult && (
                    <div className="pt-5 border-t border-border">
                      <DataPreview parseResult={activeCarrierSession.parseResult} />
                    </div>
                  )}
                </>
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
                        {store.internal.parseResult?.totalRows.toLocaleString()}{" "}
                        {t.wizard.previewRowsLabel.toLowerCase()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                      <div className="text-xs text-muted-foreground">{t.wizard.uploadCarrierTitle}</div>
                      <div className="text-sm font-medium text-foreground truncate">
                        {store.carrierFiles.map((f) => f.file.name).join(" + ")}
                      </div>
                      <div className="text-xs font-mono-code text-muted-foreground">
                        {totalCarrierRows.toLocaleString()} {t.wizard.previewRowsLabel.toLowerCase()}
                        {store.carrierFiles.length > 1
                          ? ` (${store.carrierFiles.length} files)`
                          : ""}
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
