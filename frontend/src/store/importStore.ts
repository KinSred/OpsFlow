import { create } from "zustand"
import type { ParseResult } from "../domain/import/ImportEngine"
import type { SourceType } from "../domain/import/columnInference"
import { stripDiacritics } from "../domain/import/normalization"
import {
  DEFAULT_RULE_CONFIG,
  type IssueResolution,
  type ReconRecord,
  type ResolutionStatus,
  type RuleConfig,
} from "../domain/reconciliation/engine"
import { buildDemoReconciliation, type DemoPresetId } from "../domain/demo/demoDatasets"
import { loadWorkspaceFromDb, saveWorkspaceToDb } from "./sessionDb"
import { useI18n } from "../i18n/useI18n"

const MAX_SAVED_RUNS = 30

export type FieldMapping = {
  sourceColumn: string
  targetField: string | null
}

export interface MappingProfile {
  id: string
  name: string
  sourceType: SourceType
  mappings: FieldMapping[]
  createdAt: string
  updatedAt: string
}

export interface ImportSessionState {
  file: File | null
  parseResult: ParseResult | null
  selectedSheet?: string
  headerRowIndex?: number
  isProcessing: boolean
  progress: number
  error: string | null
  mappings: FieldMapping[]
}

export interface CarrierFileSession extends ImportSessionState {
  id: string
  file: File
}

export interface ReconciliationRun {
  id: string
  name: string
  createdAt: string
  sourceType: "demo" | "upload"
  presetId?: DemoPresetId
  carrierLabel: string
  internalFileName: string
  carrierFileName: string
  carrierFileNames?: string[]
  ruleConfig: RuleConfig
  records: ReconRecord[]
  resolutions: Record<string, IssueResolution>
}

export interface ToastItem {
  id: string
  message: string
  tone: "info" | "success" | "error"
}

const initialSessionState: ImportSessionState = {
  file: null,
  parseResult: null,
  selectedSheet: undefined,
  headerRowIndex: undefined,
  isProcessing: false,
  progress: 0,
  error: null,
  mappings: [],
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function normalizeColumnKey(col: string): string {
  return stripDiacritics(col).toLowerCase().replace(/\s+/g, " ").trim()
}

function applyProfileToMappings(
  currentMappings: FieldMapping[],
  profileMappings: FieldMapping[]
): { nextMappings: FieldMapping[]; appliedCount: number } {
  const exactMap = new Map<string, string | null>()
  const normMap = new Map<string, string | null>()
  for (const pm of profileMappings) {
    exactMap.set(pm.sourceColumn, pm.targetField)
    normMap.set(normalizeColumnKey(pm.sourceColumn), pm.targetField)
  }

  let appliedCount = 0
  const nextMappings = currentMappings.map((m) => {
    if (exactMap.has(m.sourceColumn)) {
      appliedCount++
      return { sourceColumn: m.sourceColumn, targetField: exactMap.get(m.sourceColumn) ?? null }
    }
    const norm = normalizeColumnKey(m.sourceColumn)
    if (normMap.has(norm)) {
      appliedCount++
      return { sourceColumn: m.sourceColumn, targetField: normMap.get(norm) ?? null }
    }
    return { ...m }
  })

  return { nextMappings, appliedCount }
}

interface ImportState {
  internal: ImportSessionState
  /** Multi-file carrier statements queue */
  carrierFiles: CarrierFileSession[]
  activeCarrierFileId: string | null

  // Persisted runs, rules & saved mapping profiles (IndexedDB)
  runs: ReconciliationRun[]
  activeRunId: string | null
  ruleConfig: RuleConfig
  mappingProfiles: MappingProfile[]
  isHydrated: boolean
  storageWarning: string | null

  // Derived active-run shortcuts for convenience
  reconResults: ReconRecord[]
  resolutions: Record<string, IssueResolution>

  // UI toasts
  toasts: ToastItem[]

  // IndexedDB hydration
  hydrateStore: () => Promise<void>

  // Internal file session actions
  setInternalFile: (file: File | null) => void
  setInternalParseResult: (result: ParseResult | null) => void
  setInternalProcessing: (isProcessing: boolean) => void
  setInternalProgress: (progress: number) => void
  setInternalError: (error: string | null) => void
  setInternalSheetAndHeader: (sheetName?: string, headerRowIndex?: number) => void
  updateInternalMapping: (sourceColumn: string, targetField: string | null) => void
  autoMapInternal: (inferences: ParseResult["schema"]["inferences"]) => void
  resetInternal: () => void

  // Multi-file carrier batch actions
  addCarrierFile: (file: File) => string
  removeCarrierFile: (fileId: string) => void
  setActiveCarrierFile: (fileId: string | null) => void
  setCarrierFileParseResult: (fileId: string, result: ParseResult | null) => void
  setCarrierFileProcessing: (fileId: string, isProcessing: boolean) => void
  setCarrierFileProgress: (fileId: string, progress: number) => void
  setCarrierFileError: (fileId: string, error: string | null) => void
  setCarrierFileSheetAndHeader: (fileId: string, sheetName?: string, headerRowIndex?: number) => void
  updateCarrierFileMapping: (fileId: string, sourceColumn: string, targetField: string | null) => void
  autoMapCarrierFile: (fileId: string, inferences: ParseResult["schema"]["inferences"]) => void
  resetCarrierFiles: () => void
  resetWizardFiles: () => void

  // Saved Mapping Profiles
  saveMappingProfile: (name: string, sourceType: SourceType, mappings: FieldMapping[]) => MappingProfile
  applyMappingProfile: (
    role: SourceType,
    profileId: string,
    carrierFileId?: string
  ) => number
  deleteMappingProfile: (profileId: string) => void

  // Run lifecycle & persistence
  loadDemoPreset: (preset: DemoPresetId, customLabel?: string) => ReconciliationRun
  saveUploadedRun: (params: {
    name: string
    carrierLabel: string
    internalFileName: string
    carrierFileName: string
    carrierFileNames?: string[]
    ruleConfig: RuleConfig
    records: ReconRecord[]
  }) => ReconciliationRun
  selectRun: (runId: string) => void
  deleteRun: (runId: string) => void
  clearAllSessions: () => void

  // Exception triage (Open / Investigating / Resolved + persisted notes)
  updateIssueResolution: (issueId: string, status: ResolutionStatus, note?: string) => void
  bulkUpdateResolution: (issueIds: string[], status: ResolutionStatus) => void

  // Tolerance rule config
  updateRuleConfig: (next: RuleConfig) => void
  resetRuleConfig: () => void

  // Toasts
  addToast: (message: string, tone?: ToastItem["tone"]) => void
  dismissToast: (id: string) => void
}

let hasShownStorageWarningToast = false

export const useImportStore = create<ImportState>((set, get) => {
  const persistAsync = (overrides?: {
    runs?: ReconciliationRun[]
    activeRunId?: string | null
    ruleConfig?: RuleConfig
    mappingProfiles?: MappingProfile[]
  }) => {
    const state = get()
    const payload = {
      runs: (overrides?.runs ?? state.runs).slice(0, MAX_SAVED_RUNS),
      activeRunId: overrides?.activeRunId !== undefined ? overrides.activeRunId : state.activeRunId,
      ruleConfig: overrides?.ruleConfig ?? state.ruleConfig,
      mappingProfiles: overrides?.mappingProfiles ?? state.mappingProfiles,
    }

    void saveWorkspaceToDb(payload).then((res) => {
      if (!res.ok) {
        const warningText = useI18n.getState().t.toasts.storagePersistWarning
        set({ storageWarning: res.error ?? warningText })
        if (!hasShownStorageWarningToast) {
          hasShownStorageWarningToast = true
          get().addToast(warningText, "error")
        }
      } else if (get().storageWarning !== null) {
        set({ storageWarning: null })
      }
    })
  }

  return {
    internal: { ...initialSessionState },
    carrierFiles: [],
    activeCarrierFileId: null,

    runs: [],
    activeRunId: null,
    ruleConfig: DEFAULT_RULE_CONFIG,
    mappingProfiles: [],
    isHydrated: false,
    storageWarning: null,
    reconResults: [],
    resolutions: {},
    toasts: [],

    hydrateStore: async () => {
      if (get().isHydrated) return
      const res = await loadWorkspaceFromDb()
      if (!res.ok && res.error) {
        const warningText = useI18n.getState().t.toasts.storageLoadWarning
        set({
          isHydrated: true,
          storageWarning: res.error,
        })
        if (!hasShownStorageWarningToast) {
          hasShownStorageWarningToast = true
          get().addToast(warningText, "error")
        }
        return
      }

      const data = res.data
      if (!data) {
        set({ isHydrated: true })
        return
      }

      // Preserve any run already loaded before hydration resolved
      const currentRuns = get().runs
      const mergedRuns =
        currentRuns.length > 0
          ? [...currentRuns, ...data.runs.filter((r) => !currentRuns.some((cr) => cr.id === r.id))].slice(
              0,
              MAX_SAVED_RUNS
            )
          : data.runs
      const activeId = get().activeRunId ?? data.activeRunId ?? mergedRuns[0]?.id ?? null
      const activeRun = mergedRuns.find((r) => r.id === activeId) ?? null

      set({
        runs: mergedRuns,
        activeRunId: activeId,
        ruleConfig: data.ruleConfig,
        mappingProfiles: data.mappingProfiles,
        reconResults: activeRun?.records ?? [],
        resolutions: activeRun?.resolutions ?? {},
        isHydrated: true,
        storageWarning: null,
      })
    },

    // Internal session actions
    setInternalFile: (file) =>
      set((state) => ({
        internal: {
          ...state.internal,
          file,
          selectedSheet: undefined,
          headerRowIndex: undefined,
          error: null,
          progress: 0,
        },
      })),

    setInternalParseResult: (parseResult) =>
      set((state) => ({
        internal: {
          ...state.internal,
          parseResult,
          selectedSheet: parseResult?.metadata.selectedSheet,
          headerRowIndex: parseResult?.metadata.headerRowIndex,
        },
      })),

    setInternalProcessing: (isProcessing) =>
      set((state) => ({
        internal: { ...state.internal, isProcessing },
      })),

    setInternalProgress: (progress) =>
      set((state) => ({
        internal: { ...state.internal, progress },
      })),

    setInternalError: (error) =>
      set((state) => ({
        internal: { ...state.internal, error, isProcessing: false },
      })),

    setInternalSheetAndHeader: (selectedSheet, headerRowIndex) =>
      set((state) => ({
        internal: { ...state.internal, selectedSheet, headerRowIndex },
      })),

    updateInternalMapping: (sourceColumn, targetField) =>
      set((state) => {
        const next = state.internal.mappings.map((m) => ({ ...m }))
        const idx = next.findIndex((m) => m.sourceColumn === sourceColumn)
        if (idx >= 0) next[idx].targetField = targetField
        else next.push({ sourceColumn, targetField })
        return { internal: { ...state.internal, mappings: next } }
      }),

    autoMapInternal: (inferences) =>
      set((state) => ({
        internal: {
          ...state.internal,
          mappings: inferences.map((inf) => ({
            sourceColumn: inf.sourceColumn,
            targetField: inf.inferredField,
          })),
        },
      })),

    resetInternal: () =>
      set({
        internal: { ...initialSessionState },
      }),

    // Multi-file carrier actions
    addCarrierFile: (file) => {
      const id = generateId("cfile")
      const entry: CarrierFileSession = {
        ...initialSessionState,
        id,
        file,
      }
      set((state) => ({
        carrierFiles: [...state.carrierFiles, entry],
        activeCarrierFileId: state.activeCarrierFileId ?? id,
      }))
      return id
    },

    removeCarrierFile: (fileId) =>
      set((state) => {
        const next = state.carrierFiles.filter((f) => f.id !== fileId)
        const nextActive =
          state.activeCarrierFileId === fileId ? (next[0]?.id ?? null) : state.activeCarrierFileId
        return {
          carrierFiles: next,
          activeCarrierFileId: nextActive,
        }
      }),

    setActiveCarrierFile: (fileId) => set({ activeCarrierFileId: fileId }),

    setCarrierFileParseResult: (fileId, parseResult) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === fileId
            ? {
                ...f,
                parseResult,
                selectedSheet: parseResult?.metadata.selectedSheet,
                headerRowIndex: parseResult?.metadata.headerRowIndex,
              }
            : f
        ),
      })),

    setCarrierFileProcessing: (fileId, isProcessing) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === fileId ? { ...f, isProcessing } : f
        ),
      })),

    setCarrierFileProgress: (fileId, progress) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === fileId ? { ...f, progress } : f
        ),
      })),

    setCarrierFileError: (fileId, error) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === fileId ? { ...f, error, isProcessing: false } : f
        ),
      })),

    setCarrierFileSheetAndHeader: (fileId, selectedSheet, headerRowIndex) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === fileId ? { ...f, selectedSheet, headerRowIndex } : f
        ),
      })),

    updateCarrierFileMapping: (fileId, sourceColumn, targetField) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) => {
          if (f.id !== fileId) return f
          const next = f.mappings.map((m) => ({ ...m }))
          const idx = next.findIndex((m) => m.sourceColumn === sourceColumn)
          if (idx >= 0) next[idx].targetField = targetField
          else next.push({ sourceColumn, targetField })
          return { ...f, mappings: next }
        }),
      })),

    autoMapCarrierFile: (fileId, inferences) =>
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === fileId
            ? {
                ...f,
                mappings: inferences.map((inf) => ({
                  sourceColumn: inf.sourceColumn,
                  targetField: inf.inferredField,
                })),
              }
            : f
        ),
      })),

    resetCarrierFiles: () =>
      set({
        carrierFiles: [],
        activeCarrierFileId: null,
      }),

    resetWizardFiles: () =>
      set({
        internal: { ...initialSessionState },
        carrierFiles: [],
        activeCarrierFileId: null,
      }),

    // Saved Mapping Profiles
    saveMappingProfile: (name, sourceType, mappings) => {
      const trimmed = name.trim()
      const now = new Date().toISOString()
      const existing = get().mappingProfiles.find(
        (p) => p.sourceType === sourceType && p.name.toLowerCase() === trimmed.toLowerCase()
      )

      const profile: MappingProfile = existing
        ? {
            ...existing,
            name: trimmed,
            mappings: mappings.map((m) => ({ ...m })),
            updatedAt: now,
          }
        : {
            id: generateId("profile"),
            name: trimmed,
            sourceType,
            mappings: mappings.map((m) => ({ ...m })),
            createdAt: now,
            updatedAt: now,
          }

      const nextProfiles = existing
        ? get().mappingProfiles.map((p) => (p.id === existing.id ? profile : p))
        : [profile, ...get().mappingProfiles]

      set({ mappingProfiles: nextProfiles })
      persistAsync({ mappingProfiles: nextProfiles })
      return profile
    },

    applyMappingProfile: (role, profileId, carrierFileId) => {
      const profile = get().mappingProfiles.find((p) => p.id === profileId && p.sourceType === role)
      if (!profile) return 0

      if (role === "internal") {
        const { nextMappings, appliedCount } = applyProfileToMappings(
          get().internal.mappings,
          profile.mappings
        )
        set((state) => ({
          internal: { ...state.internal, mappings: nextMappings },
        }))
        return appliedCount
      }

      const targetId = carrierFileId ?? get().activeCarrierFileId ?? get().carrierFiles[0]?.id
      const target = get().carrierFiles.find((f) => f.id === targetId)
      if (!target) return 0

      const { nextMappings, appliedCount } = applyProfileToMappings(
        target.mappings,
        profile.mappings
      )
      set((state) => ({
        carrierFiles: state.carrierFiles.map((f) =>
          f.id === target.id ? { ...f, mappings: nextMappings } : f
        ),
      }))
      return appliedCount
    },

    deleteMappingProfile: (profileId) => {
      const nextProfiles = get().mappingProfiles.filter((p) => p.id !== profileId)
      set({ mappingProfiles: nextProfiles })
      persistAsync({ mappingProfiles: nextProfiles })
    },

    // Run lifecycle
    loadDemoPreset: (preset, customLabel) => {
      const ruleConfig = get().ruleConfig
      const { meta, records } = buildDemoReconciliation(preset, ruleConfig)
      const run: ReconciliationRun = {
        id: generateId("run"),
        name: customLabel ?? `Demo · ${meta.carrierLabel}`,
        createdAt: new Date().toISOString(),
        sourceType: "demo",
        presetId: preset,
        carrierLabel: meta.carrierLabel,
        internalFileName: meta.internalFileName,
        carrierFileName: meta.carrierFileName,
        ruleConfig: {
          tolerance: { ...ruleConfig.tolerance },
          defaultCarrier: meta.defaultCarrier,
        },
        records,
        resolutions: {},
      }

      const nextRuns = [run, ...get().runs].slice(0, MAX_SAVED_RUNS)
      set({
        runs: nextRuns,
        activeRunId: run.id,
        reconResults: run.records,
        resolutions: run.resolutions,
      })
      persistAsync({ runs: nextRuns, activeRunId: run.id })

      return run
    },

    saveUploadedRun: ({
      name,
      carrierLabel,
      internalFileName,
      carrierFileName,
      carrierFileNames,
      ruleConfig,
      records,
    }) => {
      const run: ReconciliationRun = {
        id: generateId("run"),
        name,
        createdAt: new Date().toISOString(),
        sourceType: "upload",
        carrierLabel,
        internalFileName,
        carrierFileName,
        carrierFileNames,
        ruleConfig,
        records,
        resolutions: {},
      }

      const nextRuns = [run, ...get().runs].slice(0, MAX_SAVED_RUNS)
      set({
        runs: nextRuns,
        activeRunId: run.id,
        reconResults: run.records,
        resolutions: run.resolutions,
      })
      persistAsync({ runs: nextRuns, activeRunId: run.id })

      return run
    },

    selectRun: (runId) => {
      const target = get().runs.find((r) => r.id === runId)
      if (!target) return
      set({
        activeRunId: target.id,
        reconResults: target.records,
        resolutions: target.resolutions,
      })
      persistAsync({ activeRunId: target.id })
    },

    deleteRun: (runId) => {
      const nextRuns = get().runs.filter((r) => r.id !== runId)
      const nextActive =
        get().activeRunId === runId
          ? (nextRuns[0] ?? null)
          : (nextRuns.find((r) => r.id === get().activeRunId) ?? null)
      const nextActiveId = nextActive?.id ?? null

      set({
        runs: nextRuns,
        activeRunId: nextActiveId,
        reconResults: nextActive?.records ?? [],
        resolutions: nextActive?.resolutions ?? {},
      })
      persistAsync({ runs: nextRuns, activeRunId: nextActiveId })
    },

    clearAllSessions: () => {
      set({
        runs: [],
        activeRunId: null,
        reconResults: [],
        resolutions: {},
        internal: { ...initialSessionState },
        carrierFiles: [],
        activeCarrierFileId: null,
      })
      persistAsync({ runs: [], activeRunId: null })
    },

    updateIssueResolution: (issueId, status, note) => {
      const activeId = get().activeRunId
      if (!activeId) return

      const existing = get().resolutions[issueId]
      const nextEntry: IssueResolution = {
        status,
        note: note !== undefined ? note : (existing?.note ?? ""),
        updatedAt: new Date().toISOString(),
      }

      const nextResolutions = {
        ...get().resolutions,
        [issueId]: nextEntry,
      }

      const nextRuns = get().runs.map((run) =>
        run.id === activeId ? { ...run, resolutions: nextResolutions } : run
      )

      set({
        resolutions: nextResolutions,
        runs: nextRuns,
      })
      persistAsync({ runs: nextRuns, activeRunId: activeId })
    },

    bulkUpdateResolution: (issueIds, status) => {
      const activeId = get().activeRunId
      if (!activeId || issueIds.length === 0) return

      const now = new Date().toISOString()
      const nextResolutions = { ...get().resolutions }

      for (const id of issueIds) {
        const existing = nextResolutions[id]
        nextResolutions[id] = {
          status,
          note: existing?.note ?? "",
          updatedAt: now,
        }
      }

      const nextRuns = get().runs.map((run) =>
        run.id === activeId ? { ...run, resolutions: nextResolutions } : run
      )

      set({
        resolutions: nextResolutions,
        runs: nextRuns,
      })
      persistAsync({ runs: nextRuns, activeRunId: activeId })
    },

    updateRuleConfig: (next) => {
      set({ ruleConfig: next })
      persistAsync({ ruleConfig: next })
    },

    resetRuleConfig: () => {
      set({ ruleConfig: DEFAULT_RULE_CONFIG })
      persistAsync({ ruleConfig: DEFAULT_RULE_CONFIG })
    },

    addToast: (message, tone = "info") => {
      const id = generateId("toast")
      set((state) => ({
        toasts: [...state.toasts.slice(-3), { id, message, tone }],
      }))
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          get().dismissToast(id)
        }, 4200)
      }
    },

    dismissToast: (id) =>
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      })),
  }
})
