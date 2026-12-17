import { create } from "zustand"
import type { ParseResult } from "../domain/import/ImportEngine"
import {
  DEFAULT_RULE_CONFIG,
  type IssueResolution,
  type ReconRecord,
  type ResolutionStatus,
  type RuleConfig,
} from "../domain/reconciliation/engine"
import { buildDemoReconciliation, type DemoPresetId } from "../domain/demo/demoDatasets"

const STORAGE_KEY = "opsflow:sessions:v1"
const MAX_SAVED_RUNS = 15

export type FieldMapping = {
  sourceColumn: string
  targetField: string | null
}

export interface ImportSessionState {
  file: File | null
  parseResult: ParseResult | null
  isProcessing: boolean
  progress: number
  error: string | null
  mappings: FieldMapping[]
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
  ruleConfig: RuleConfig
  records: ReconRecord[]
  resolutions: Record<string, IssueResolution>
}

export interface ToastItem {
  id: string
  message: string
  tone: "info" | "success" | "error"
}

interface PersistedSnapshot {
  version: 1
  runs: ReconciliationRun[]
  activeRunId: string | null
  ruleConfig: RuleConfig
}

const initialSessionState: ImportSessionState = {
  file: null,
  parseResult: null,
  isProcessing: false,
  progress: 0,
  error: null,
  mappings: [],
}

function loadPersistedState(): {
  runs: ReconciliationRun[]
  activeRunId: string | null
  ruleConfig: RuleConfig
} {
  if (typeof window === "undefined") {
    return { runs: [], activeRunId: null, ruleConfig: DEFAULT_RULE_CONFIG }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { runs: [], activeRunId: null, ruleConfig: DEFAULT_RULE_CONFIG }
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSnapshot>
    const runs = Array.isArray(parsed.runs) ? parsed.runs : []
    const activeRunId =
      typeof parsed.activeRunId === "string" && runs.some((r) => r.id === parsed.activeRunId)
        ? parsed.activeRunId
        : runs[0]?.id ?? null
    const ruleConfig: RuleConfig = {
      tolerance: {
        ...DEFAULT_RULE_CONFIG.tolerance,
        ...(parsed.ruleConfig?.tolerance ?? {}),
      },
      defaultCarrier: parsed.ruleConfig?.defaultCarrier,
    }
    return { runs, activeRunId, ruleConfig }
  } catch {
    return { runs: [], activeRunId: null, ruleConfig: DEFAULT_RULE_CONFIG }
  }
}

function savePersistedState(runs: ReconciliationRun[], activeRunId: string | null, ruleConfig: RuleConfig) {
  if (typeof window === "undefined") return
  try {
    const payload: PersistedSnapshot = {
      version: 1,
      runs: runs.slice(0, MAX_SAVED_RUNS),
      activeRunId,
      ruleConfig,
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore quota or private-mode localStorage errors
  }
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

interface ImportState {
  internal: ImportSessionState
  carrier: ImportSessionState

  // Persisted runs & rules
  runs: ReconciliationRun[]
  activeRunId: string | null
  ruleConfig: RuleConfig

  // Derived active-run shortcuts for convenience
  reconResults: ReconRecord[]
  resolutions: Record<string, IssueResolution>

  // UI toasts
  toasts: ToastItem[]

  // Wizard file session actions
  setFile: (role: "internal" | "carrier", file: File | null) => void
  setParseResult: (role: "internal" | "carrier", result: ParseResult | null) => void
  setIsProcessing: (role: "internal" | "carrier", isProcessing: boolean) => void
  setProgress: (role: "internal" | "carrier", progress: number) => void
  setError: (role: "internal" | "carrier", error: string | null) => void
  updateMapping: (role: "internal" | "carrier", sourceColumn: string, targetField: string | null) => void
  autoMap: (role: "internal" | "carrier", inferences: ParseResult["schema"]["inferences"]) => void
  reset: (role: "internal" | "carrier") => void
  resetWizardFiles: () => void

  // Run lifecycle & persistence
  loadDemoPreset: (preset: DemoPresetId, customLabel?: string) => ReconciliationRun
  saveUploadedRun: (params: {
    name: string
    carrierLabel: string
    internalFileName: string
    carrierFileName: string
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

const initialPersisted = loadPersistedState()
const initialActiveRun = initialPersisted.runs.find((r) => r.id === initialPersisted.activeRunId) ?? null

export const useImportStore = create<ImportState>((set, get) => ({
  internal: { ...initialSessionState },
  carrier: { ...initialSessionState },

  runs: initialPersisted.runs,
  activeRunId: initialPersisted.activeRunId,
  ruleConfig: initialPersisted.ruleConfig,
  reconResults: initialActiveRun?.records ?? [],
  resolutions: initialActiveRun?.resolutions ?? {},
  toasts: [],

  setFile: (role, file) =>
    set((state) => ({
      [role]: { ...state[role], file, error: null, progress: 0 },
    })),

  setParseResult: (role, parseResult) =>
    set((state) => ({
      [role]: { ...state[role], parseResult },
    })),

  setIsProcessing: (role, isProcessing) =>
    set((state) => ({
      [role]: { ...state[role], isProcessing },
    })),

  setProgress: (role, progress) =>
    set((state) => ({
      [role]: { ...state[role], progress },
    })),

  setError: (role, error) =>
    set((state) => ({
      [role]: { ...state[role], error, isProcessing: false },
    })),

  updateMapping: (role, sourceColumn, targetField) =>
    set((state) => {
      const session = state[role]
      const newMappings = session.mappings.map((m) => ({ ...m }))
      const idx = newMappings.findIndex((m) => m.sourceColumn === sourceColumn)
      if (idx >= 0) {
        newMappings[idx].targetField = targetField
      } else {
        newMappings.push({ sourceColumn, targetField })
      }
      return {
        [role]: { ...session, mappings: newMappings },
      }
    }),

  autoMap: (role, inferences) =>
    set((state) => ({
      [role]: {
        ...state[role],
        mappings: inferences.map((inf) => ({
          sourceColumn: inf.sourceColumn,
          targetField: inf.inferredField,
        })),
      },
    })),

  reset: (role) =>
    set({
      [role]: { ...initialSessionState },
    }),

  resetWizardFiles: () =>
    set({
      internal: { ...initialSessionState },
      carrier: { ...initialSessionState },
    }),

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
    savePersistedState(nextRuns, run.id, ruleConfig)

    set({
      runs: nextRuns,
      activeRunId: run.id,
      reconResults: run.records,
      resolutions: run.resolutions,
    })

    return run
  },

  saveUploadedRun: ({ name, carrierLabel, internalFileName, carrierFileName, ruleConfig, records }) => {
    const run: ReconciliationRun = {
      id: generateId("run"),
      name,
      createdAt: new Date().toISOString(),
      sourceType: "upload",
      carrierLabel,
      internalFileName,
      carrierFileName,
      ruleConfig,
      records,
      resolutions: {},
    }

    const nextRuns = [run, ...get().runs].slice(0, MAX_SAVED_RUNS)
    savePersistedState(nextRuns, run.id, get().ruleConfig)

    set({
      runs: nextRuns,
      activeRunId: run.id,
      reconResults: run.records,
      resolutions: run.resolutions,
    })

    return run
  },

  selectRun: (runId) => {
    const target = get().runs.find((r) => r.id === runId)
    if (!target) return
    savePersistedState(get().runs, target.id, get().ruleConfig)
    set({
      activeRunId: target.id,
      reconResults: target.records,
      resolutions: target.resolutions,
    })
  },

  deleteRun: (runId) => {
    const nextRuns = get().runs.filter((r) => r.id !== runId)
    const nextActive =
      get().activeRunId === runId ? (nextRuns[0] ?? null) : (nextRuns.find((r) => r.id === get().activeRunId) ?? null)
    const nextActiveId = nextActive?.id ?? null

    savePersistedState(nextRuns, nextActiveId, get().ruleConfig)
    set({
      runs: nextRuns,
      activeRunId: nextActiveId,
      reconResults: nextActive?.records ?? [],
      resolutions: nextActive?.resolutions ?? {},
    })
  },

  clearAllSessions: () => {
    savePersistedState([], null, get().ruleConfig)
    set({
      runs: [],
      activeRunId: null,
      reconResults: [],
      resolutions: {},
      internal: { ...initialSessionState },
      carrier: { ...initialSessionState },
    })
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

    savePersistedState(nextRuns, activeId, get().ruleConfig)
    set({
      resolutions: nextResolutions,
      runs: nextRuns,
    })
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

    savePersistedState(nextRuns, activeId, get().ruleConfig)
    set({
      resolutions: nextResolutions,
      runs: nextRuns,
    })
  },

  updateRuleConfig: (next) => {
    savePersistedState(get().runs, get().activeRunId, next)
    set({ ruleConfig: next })
  },

  resetRuleConfig: () => {
    savePersistedState(get().runs, get().activeRunId, DEFAULT_RULE_CONFIG)
    set({ ruleConfig: DEFAULT_RULE_CONFIG })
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
}))
