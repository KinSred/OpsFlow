import type { InferenceReasonCode } from "../domain/import/ImportEngine"
import type { CanonicalStatus, CarrierCode } from "../domain/import/normalization"
import type {
  IssueCategory,
  IssueType,
  ReconRecordStatus,
  ResolutionStatus,
  Severity,
} from "../domain/reconciliation/engine"

export type Locale = "en" | "vi"

export interface Translations {
  meta: {
    documentTitle: string
    tagline: string
  }
  nav: {
    workspaceLabel: string
    dashboard: string
    wizard: string
    exceptions: string
    history: string
    openMenu: string
    closeMenu: string
    localPrivacyNote: string
    versionLabel: string
  }
  header: {
    activeRun: string
    noActiveRun: string
    quickSearchPlaceholder: string
    quickDemo: string
    newRun: string
    languageLabel: string
    searchNoMatch: string
    searchModalTitle: string
    searchResultsOrders: string
    searchHint: string
    close: string
  }
  carriers: Record<CarrierCode, string>
  canonicalStatus: Record<CanonicalStatus, string>
  recordStatus: Record<ReconRecordStatus, string>
  resolutionStatus: Record<ResolutionStatus, string>
  severity: Record<Severity, string>
  issueCategories: Record<IssueCategory, string>
  issueTypes: Record<
    IssueType,
    {
      label: string
      explanation: string
      action: string
    }
  >
  inferenceReasons: Record<InferenceReasonCode, string>
  fieldLabels: Record<string, string>
  dashboard: {
    title: string
    subtitleActive: string
    subtitleEmpty: string
    loadDemoPrimary: string
    uploadOwnFiles: string
    demoPresetsLabel: string
    presetMulti: string
    presetGhn: string
    presetGhtk: string
    presetVtp: string
    emptyTitle: string
    emptyDescription: string
    emptyStep1Title: string
    emptyStep1Desc: string
    emptyStep2Title: string
    emptyStep2Desc: string
    emptyStep3Title: string
    emptyStep3Desc: string
    kpiTotalOrders: string
    kpiTotalOrdersHint: string
    kpiMatchRate: string
    kpiMatchRateHint: string
    kpiExceptionOrders: string
    kpiExceptionOrdersHint: string
    kpiTotalVariance: string
    kpiTotalVarianceHint: string
    kpiVarianceExceptionsCount: string
    kpiResolutionProgress: string
    kpiResolutionProgressHint: string
    breakdownTitle: string
    breakdownSubtitle: string
    matchedExact: string
    matchedTolerance: string
    exceptionsLabel: string
    discrepancyByTypeTitle: string
    noDiscrepancies: string
    carrierComparisonTitle: string
    carrierComparisonSubtitle: string
    colCarrier: string
    colOrders: string
    colMatchRate: string
    colExceptions: string
    colCodVariance: string
    colFeeVariance: string
    ordersTableTitle: string
    ordersTableSubtitle: string
    filterAllCarriers: string
    filterAllStatuses: string
    searchOrdersPlaceholder: string
    colOrderRef: string
    colRecipient: string
    colCodCompare: string
    colFeeCompare: string
    colStatus: string
    colIssues: string
    viewExceptions: string
    exportXlsx: string
    noMatchingOrders: string
    showingOrdersCount: string
    clearFilters: string
  }
  wizard: {
    title: string
    subtitle: string
    step1: string
    step2: string
    step3: string
    step4: string
    quickDemoBannerTitle: string
    quickDemoBannerDesc: string
    setupTitle: string
    setupDesc: string
    carrierPresetLabel: string
    carrierAuto: string
    toleranceSectionTitle: string
    codToleranceLabel: string
    feeToleranceLabel: string
    surchargeToleranceLabel: string
    weightToleranceLabel: string
    uploadInternalTitle: string
    uploadInternalDesc: string
    uploadCarrierTitle: string
    uploadCarrierDesc: string
    dropzoneTitle: string
    dropzoneSubtitle: string
    dropzoneMaxSize: string
    downloadSamplesLabel: string
    sampleInternal: string
    sampleGhn: string
    sampleGhtk: string
    sampleVtp: string
    sampleCombined: string
    changeFile: string
    parsingStatus: string
    parsedReady: string
    parseFailed: string
    fileTooLargeError: string
    unsupportedFormatError: string
    mappingTitleInternal: string
    mappingTitleCarrier: string
    mappingSubtitle: string
    missingRequired: string
    requiredReady: string
    colSourceColumn: string
    colSampleValues: string
    colConfidence: string
    colTargetField: string
    confidenceHigh: string
    confidenceMedium: string
    confidenceLow: string
    noSamples: string
    duplicateFieldWarning: string
    ignoreColumn: string
    ignoreColumnOption: string
    searchFieldPlaceholder: string
    suggestedGroup: string
    allFieldsGroup: string
    requiredTag: string
    alreadyMappedHint: string
    noFieldFound: string
    previewTitle: string
    previewFileLabel: string
    previewSizeLabel: string
    previewRowsLabel: string
    previewEmptyCell: string
    previewNoData: string
    previewFirstRows: string
    runSectionTitle: string
    runSectionDesc: string
    runButton: string
    runningTitle: string
    runningDesc: string
    completedTitle: string
    completedDesc: string
    openDashboard: string
    openExceptions: string
    startAnother: string
    back: string
    continue: string
    runNamePlaceholder: string
    runNameLabel: string
    defaultRunName: string
  }
  exceptions: {
    title: string
    subtitle: string
    emptyTitle: string
    emptyDesc: string
    loadDemoCta: string
    startWizardCta: string
    allTab: string
    searchPlaceholder: string
    categoryFilterLabel: string
    allCategories: string
    carrierFilterLabel: string
    allCarriers: string
    selectedCount: string
    markOpen: string
    markInvestigating: string
    markResolved: string
    clearSelection: string
    exportFilteredCsv: string
    exportFullXlsx: string
    colSelect: string
    colReference: string
    colIssue: string
    colComparison: string
    colAction: string
    colResolution: string
    internalLabel: string
    carrierLabel: string
    varianceLabel: string
    toleranceLabel: string
    toleranceExact: string
    addNote: string
    editNote: string
    noteModalTitle: string
    noteLabel: string
    notePlaceholder: string
    statusLabel: string
    saveChanges: string
    cancel: string
    updatedAtLabel: string
    noMatchingExceptions: string
    resetFilters: string
    showingCount: string
    selectAllAria: string
    selectRowAria: string
  }
  history: {
    title: string
    subtitle: string
    runsTitle: string
    runsSubtitle: string
    clearAllSessions: string
    clearConfirmTitle: string
    clearConfirmDesc: string
    confirmClear: string
    cancel: string
    noRunsTitle: string
    noRunsDesc: string
    activeBadge: string
    demoBadge: string
    uploadBadge: string
    activateRun: string
    deleteRun: string
    colRun: string
    colSource: string
    colOrders: string
    colMatchRate: string
    colVariance: string
    colResolved: string
    colActions: string
    rulesTitle: string
    rulesSubtitle: string
    saveRules: string
    resetRules: string
    rulesSavedNotice: string
    codToleranceHelp: string
    feeToleranceHelp: string
    surchargeToleranceHelp: string
    weightGramsLabel: string
    weightGramsHelp: string
    weightPercentLabel: string
    weightPercentHelp: string
  }
  toasts: {
    demoLoaded: string
    reconciliationDone: string
    reconciliationError: string
    exportCsvDone: string
    exportXlsxDone: string
    bulkUpdated: string
    noteSaved: string
    rulesSaved: string
    rulesReset: string
    sessionsCleared: string
    runDeleted: string
    runSwitched: string
  }
  exportLabels: {
    sheetSummary: string
    sheetExceptions: string
    sheetAllOrders: string
    metricCol: string
    valueCol: string
    metricRunName: string
    metricExportedAt: string
    metricTotalOrders: string
    metricMatchedOrders: string
    metricToleranceOrders: string
    metricExceptionOrders: string
    metricMatchRate: string
    metricTotalCodVariance: string
    metricTotalFeeVariance: string
    metricTotalFinancialVariance: string
    metricResolvedIssues: string
    colCarrier: string
    colTrackingCode: string
    colOrderCode: string
    colRecipient: string
    colRecordStatus: string
    colInternalCod: string
    colCarrierCod: string
    colInternalFee: string
    colCarrierFee: string
    colIssueType: string
    colSeverity: string
    colField: string
    colInternalValue: string
    colCarrierValue: string
    colDifference: string
    colTolerance: string
    colResolutionStatus: string
    colAuditNote: string
    colUpdatedAt: string
  }
}
